import { beforeEach, describe, expect, it, vi } from "vitest";

const reactMocks = vi.hoisted(() => ({
	useMemo: vi.fn((factory: () => unknown) => factory()),
	useRef: vi.fn(),
}));

const animatedMocks = vi.hoisted(() => ({
	start: vi.fn(),
	timing: vi.fn(),
	Value: vi.fn(function (this: any) {
		this.interpolate = vi.fn(() => "interp");
	}),
}));

vi.mock("react", async (importOriginal) => {
	const actual = await importOriginal<typeof import("react")>();
	return {
		...actual,
		useMemo: reactMocks.useMemo,
		useRef: reactMocks.useRef,
	};
});

vi.mock("@expo/vector-icons/Ionicons", () => ({
	default: (props: any) => ({ type: "Ionicons", props }),
}));

vi.mock("expo-linear-gradient", () => ({
	LinearGradient: (props: any) => ({ type: "LinearGradient", props }),
}));

vi.mock("../../assets/centurion.png", () => ({ default: "centurion" }));

vi.mock("react-native", () => ({
	Image: (props: any) => ({ type: "Image", props }),
	Animated: {
		timing: animatedMocks.timing,
		Value: animatedMocks.Value,
		View: (props: any) => ({ type: "Animated.View", props }),
	},
	Pressable: (props: any) => ({ type: "Pressable", props }),
	StyleSheet: { create: (styles: any) => styles },
	View: (props: any) => ({ type: "View", props }),
}));

vi.mock("@/components/MarqueeText", () => ({
	default: (props: any) => ({ type: "MarqueeText", props }),
}));

vi.mock("@/components/CustomText", () => ({
	default: (props: any) => ({ type: "CustomText", props }),
}));

import PaymentCard from "@/components/PaymentCard";
import type CardType from "@/types/CardType";

const findByPredicate = (
	node: any,
	predicate: (candidate: any) => boolean,
	acc: any[] = [],
): any[] => {
	if (!node) return acc;
	if (Array.isArray(node)) {
		node.forEach((child) => findByPredicate(child, predicate, acc));
		return acc;
	}
	if (predicate(node)) acc.push(node);
	if (node.props) {
		Object.values(node.props).forEach((value) =>
			findByPredicate(value, predicate, acc),
		);
	}
	return acc;
};

const CARD = {
	cardNumber: "4111111111111111",
	cardType: "CREDIT_CARD" as CardType,
	createdAt: 0,
	cvv: "123",
	expiry: "12/30",
	id: "c1",
	name: "Personal Visa",
	network: "Visa",
	pin: "9876",
	updatedAt: 0,
};

const textsOf = (tree: any): string[] =>
	findByPredicate(
		tree,
		(node) => typeof node?.props?.children === "string",
	).map((node) => node.props.children);

describe("PaymentCard", () => {
	beforeEach(() => {
		reactMocks.useRef.mockReset();
		reactMocks.useRef.mockImplementation(() => ({ current: null }));
		reactMocks.useMemo.mockClear();
		animatedMocks.Value.mockClear();
		animatedMocks.timing.mockReset();
		animatedMocks.start.mockReset();
		animatedMocks.timing.mockReturnValue({ start: animatedMocks.start });
	});

	it("renders the front face with masked number and name", () => {
		const tree = PaymentCard({ card: CARD });
		const texts = textsOf(tree);
		expect(texts).toContain("••••  ••••  ••••  1111");
		expect(texts).toContain("Personal Visa");
		expect(texts).not.toContain("Card name");
		expect(texts).not.toContain("Valid thru");
		expect(
			findByPredicate(
				tree,
				(node) =>
					typeof node?.type === "function" &&
					node?.props?.label === "VISA",
			),
		).toHaveLength(2);
	});

	it("renders the full number on the front when revealed", () => {
		const tree = PaymentCard({ card: CARD, isRevealed: true });
		expect(textsOf(tree)).toContain("4111  1111  1111  1111");
		expect(textsOf(tree)).not.toContain("••••  ••••  ••••  1111");
	});

	it("renders the back face with cvv, full number, and pin", () => {
		const onCopy = vi.fn();
		const tree = PaymentCard({ card: CARD, onCopy });
		const texts = textsOf(tree);
		expect(texts).toContain("123");
		const backRows = findByPredicate(
			tree,
			(node) =>
				typeof node?.type === "function" &&
				node.type.name === "BackRow" &&
				typeof node?.props?.value === "string" &&
				typeof node?.props?.label === "string",
		);
		expect(backRows.map((node) => node.props.label)).toEqual([
			"Card number",
			"Expiry",
			"PIN",
		]);
		expect(backRows.map((node) => node.props.value)).toEqual([
			"4111  1111  1111  1111",
			"12/30",
			"9876",
		]);

		const pressCopy = (host: any, label: string): void => {
			const button = findByPredicate(
				host,
				(node) =>
					typeof node?.type === "function" &&
					node.type.name === "CopyFieldButton" &&
					node?.props?.label === label,
			)[0];
			const pressable = findByPredicate(
				button.type(button.props),
				(node) => node?.props?.accessibilityLabel === `Copy ${label}`,
			)[0];
			pressable.props.onPress();
		};

		pressCopy(tree, "CVV");
		expect(onCopy).toHaveBeenCalledWith("123", "CVV");

		const numberRow = backRows[0];
		pressCopy(numberRow.type(numberRow.props), "Card number");
		expect(onCopy).toHaveBeenCalledWith(
			"4111  1111  1111  1111",
			"Card number",
		);
	});

	it("flips forward and back on press", () => {
		const tree = PaymentCard({ card: CARD });
		const card = findByPredicate(
			tree,
			(node) => typeof node?.props?.onPress === "function",
		)[0];
		card.props.onPress();
		expect(animatedMocks.timing).toHaveBeenCalledWith(
			expect.anything(),
			expect.objectContaining({ toValue: 1 }),
		);
		expect(animatedMocks.start).toHaveBeenCalled();
	});

	it("flips back to the front when already flipped", () => {
		reactMocks.useRef
			.mockImplementationOnce(() => ({ current: null }))
			.mockImplementation(() => ({ current: true }));
		const tree = PaymentCard({ card: CARD });
		findByPredicate(
			tree,
			(node) => typeof node?.props?.onPress === "function",
		)[0].props.onPress();
		expect(animatedMocks.timing).toHaveBeenCalledWith(
			expect.anything(),
			expect.objectContaining({ toValue: 0 }),
		);
	});

	it("hides cvv, expiry, and pin for identity cards", () => {
		const tree = PaymentCard({
			card: {
				...CARD,
				cardType: "IDENTITY_CARD",
				cvv: "",
				expiry: "",
				name: "Office Badge",
				network: "",
				pin: "",
			},
		});
		const texts = textsOf(tree);
		expect(texts).not.toContain("Valid thru");
		expect(texts).not.toContain("Card name");
		expect(texts).toContain("Office Badge");
		expect(
			findByPredicate(
				tree,
				(node) =>
					typeof node?.type === "function" &&
					node?.props?.label === "IDENTITY",
			),
		).toHaveLength(2);
		const rowLabels = findByPredicate(
			tree,
			(node) =>
				typeof node?.type === "function" &&
				typeof node?.props?.value === "string" &&
				typeof node?.props?.label === "string",
		).map((node) => node.props.label);
		expect(rowLabels).toEqual(["Card number"]);
		expect(texts).not.toContain("PIN");
	});

	it.each([
		{ expected: "mastercard", network: "Mastercard" },
		{ expected: "VISA", network: "visa" },
		{ expected: "RuPay", network: "RuPay" },
		{ expected: "UnionPay", network: "UnionPay" },
		{ expected: "DISCOVER", network: "discover" },
		{ expected: "Diners Club", network: "Diners" },
		{ expected: "JCB", network: "jcb" },
		{ expected: "maestro", network: "maestro" },
	])(
		"renders the $expected network wordmark and mark",
		({ network, expected }) => {
			const tree = PaymentCard({
				card: { ...CARD, cvv: "", network },
			});
			const marks = findByPredicate(
				tree,
				(node) =>
					typeof node?.type === "function" &&
					node?.props?.label === expected,
			);
			expect(marks).toHaveLength(2);
			for (const mark of marks) {
				const rendered = mark.type(mark.props);
				expect(rendered).toBeTruthy();
			}
		},
	);

	it.each([
		{
			expected: "AADHAAR",
			header: "Government of India",
			network: "Aadhaar Card",
		},
		{
			expected: "PAN CARD",
			header: "INCOME TAX DEPARTMENT",
			network: "My PAN",
		},
		{ expected: "DRIVING LICENCE", network: "Driving Licence" },
		{ expected: "IDENTITY", network: "Office Badge" },
	])(
		"renders the $expected identity document wordmark",
		({ network, expected, header }) => {
			const tree = PaymentCard({
				card: { ...CARD, cardType: "IDENTITY_CARD", network },
			});
			const marks = findByPredicate(
				tree,
				(node) =>
					typeof node?.type === "function" &&
					node?.props?.label === expected,
			);
			expect(marks.length).toBeGreaterThanOrEqual(1);
			for (const mark of marks) {
				expect(mark.type(mark.props)).toBeTruthy();
			}
			if (header) {
				expect(textsOf(tree)).toContain(header);
			}
		},
	);

	it("renders the AMEX platinum face with centered header and back mark", () => {
		const tree = PaymentCard({
			card: { ...CARD, cvv: "", network: "amex" },
		});
		expect(textsOf(tree)).toContain("AMERICAN EXPRESS");
		const marks = findByPredicate(
			tree,
			(node) =>
				typeof node?.type === "function" &&
				node?.props?.label === "AMEX",
		);
		expect(marks).toHaveLength(1);
		for (const mark of marks) {
			expect(mark.type(mark.props)).toBeTruthy();
		}
	});

	it("renders a card without a network mark or cvv row", () => {
		const tree = PaymentCard({
			card: { ...CARD, cvv: "", network: "wallet" },
		});
		expect(
			findByPredicate(
				tree,
				(node) =>
					typeof node?.type === "function" &&
					typeof node?.props?.label === "string" &&
					!node?.props?.value,
			),
		).toHaveLength(2);
		expect(
			findByPredicate(
				tree,
				(node) => node?.props?.accessibilityLabel === "Copy CVV",
			),
		).toHaveLength(0);
	});

	it("renders without copy affordances when onCopy is absent", () => {
		const tree = PaymentCard({ card: CARD });
		expect(
			findByPredicate(
				tree,
				(node) =>
					typeof node?.props?.accessibilityLabel === "string" &&
					node.props.accessibilityLabel.startsWith("Copy"),
			),
		).toHaveLength(0);
		const row = findByPredicate(
			tree,
			(node) =>
				typeof node?.type === "function" &&
				node?.props?.value === "9876",
		)[0];
		const rendered = row.type(row.props);
		expect(
			findByPredicate(
				rendered,
				(node) => typeof node?.props?.onPress === "function",
			),
		).toHaveLength(0);
		const copyBtn = findByPredicate(
			rendered,
			(node) =>
				typeof node?.type === "function" &&
				node.type.name === "CopyFieldButton",
		)[0];
		expect(copyBtn.type(copyBtn.props)).toBeNull();
		expect(row.type({ label: "X", value: "" })).toBeNull();
	});

	it("falls back to placeholder dots and name when fields are empty", () => {
		const tree = PaymentCard({
			card: {
				...CARD,
				cardNumber: "",
				name: "",
				network: "",
			},
		});
		const texts = textsOf(tree);
		expect(texts).toContain("••••  ••••  ••••  ••••");
		expect(texts).toContain("No username");
	});
});
