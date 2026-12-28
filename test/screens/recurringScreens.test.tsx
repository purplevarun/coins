import type RecurringRule from "@/types/RecurringRule";
import { beforeEach, describe, expect, it, vi } from "vitest";

const reactMocks = vi.hoisted(() => ({
	useCallback: vi.fn((fn: any) => fn),
	useEffect: vi.fn(),
	useMemo: vi.fn((factory: () => unknown) => factory()),
	useState: vi.fn(),
}));

const serviceMocks = vi.hoisted(() => ({
	deleteRecurringRule: vi.fn(),
	getCategories: vi.fn(),
	getInvestments: vi.fn(),
	getRecurringKind: vi.fn(),
	getRecurringKindLabel: vi.fn(),
	getRecurringRule: vi.fn(),
	getRecurringRules: vi.fn(),
	getSources: vi.fn(),
	saveRecurringRule: vi.fn(),
}));

const hookMocks = vi.hoisted(() => ({
	confirm: vi.fn(),
	refreshData: vi.fn(),
	showMessage: vi.fn(),
}));

const navigationMocks = vi.hoisted(() => ({
	goBack: vi.fn(),
	navigate: vi.fn(),
}));

vi.mock("react", async (importOriginal) => {
	const actual = await importOriginal<typeof import("react")>();
	return {
		...actual,
		useCallback: reactMocks.useCallback,
		useEffect: reactMocks.useEffect,
		useMemo: reactMocks.useMemo,
		useState: reactMocks.useState,
	};
});

vi.mock("react-native", () => ({
	StyleSheet: { create: (styles: any) => styles },
	View: (props: any) => ({ type: "View", props }),
}));

vi.mock("@/components/AppButton", () => ({
	default: (props: any) => ({ type: "AppButton", props }),
}));
vi.mock("@/components/CustomText", () => ({
	default: (props: any) => ({ type: "CustomText", props }),
}));
vi.mock("@/components/DateField", () => ({
	default: (props: any) => ({ type: "DateField", props }),
}));
vi.mock("@/components/EmptyState", () => ({
	default: (props: any) => ({ type: "EmptyState", props }),
}));
vi.mock("@/components/FloatingAddButton", () => ({
	default: (props: any) => ({ type: "FloatingAddButton", props }),
}));
vi.mock("@/components/GlassCard", () => ({
	default: (props: any) => ({ type: "GlassCard", props }),
}));
vi.mock("@/components/ListHeader", () => ({
	default: (props: any) => ({ type: "ListHeader", props }),
}));
vi.mock("@/components/Notice", () => ({
	default: (props: any) => ({ type: "Notice", props }),
}));
vi.mock("@/components/ScreenContainer", () => ({
	default: (props: any) => ({ type: "ScreenContainer", props }),
}));
vi.mock("@/components/ScreenList", () => ({
	default: (props: any) => ({ type: "ScreenList", props }),
}));
vi.mock("@/components/SegmentedControl", () => ({
	default: (props: any) => ({ type: "SegmentedControl", props }),
}));
vi.mock("@/components/SelectField", () => ({
	default: (props: any) => ({ type: "SelectField", props }),
}));
vi.mock("@/components/TextField", () => ({
	default: (props: any) => ({ type: "TextField", props }),
}));

vi.mock("@/hooks/useAppDialog", () => ({
	default: () => ({
		confirm: hookMocks.confirm,
		showMessage: hookMocks.showMessage,
	}),
}));
vi.mock("@/hooks/useDatabaseContext", () => ({
	default: () => ({
		database: { id: "db" },
		dataVersion: 0,
		refreshData: hookMocks.refreshData,
	}),
}));

vi.mock("@/services/recurringService", () => ({
	default: {
		deleteRecurringRule: serviceMocks.deleteRecurringRule,
		getRecurringKind: serviceMocks.getRecurringKind,
		getRecurringKindLabel: serviceMocks.getRecurringKindLabel,
		getRecurringRule: serviceMocks.getRecurringRule,
		getRecurringRules: serviceMocks.getRecurringRules,
		runDueRecurring: vi.fn(),
		saveRecurringRule: serviceMocks.saveRecurringRule,
	},
}));
vi.mock("@/services/categoryService", () => ({
	default: { getCategories: serviceMocks.getCategories },
}));
vi.mock("@/services/investmentService", () => ({
	default: { getInvestments: serviceMocks.getInvestments },
}));
vi.mock("@/services/sourceService", () => ({
	default: { getSources: serviceMocks.getSources },
}));

vi.mock("@/utils/date", () => ({
	default: { formatDate: (value: number) => `date:${value}` },
}));
vi.mock("@/utils/money", () => ({
	default: {
		formatMoney: (amount: string, code: string) => `${code} ${amount}`,
	},
}));
vi.mock("@/utils/runAfterRender", () => ({
	default: (fn: () => void) => fn(),
}));

import CustomText from "@/components/CustomText";
import DateField from "@/components/DateField";
import EmptyState from "@/components/EmptyState";
import FloatingAddButton from "@/components/FloatingAddButton";
import ScreenList from "@/components/ScreenList";
import SegmentedControl from "@/components/SegmentedControl";
import SelectField from "@/components/SelectField";
import TextField from "@/components/TextField";
import RecurringFormScreen from "@/screens/RecurringFormScreen";
import RecurringScreen from "@/screens/RecurringScreen";

const flush = async (): Promise<void> => {
	await Promise.resolve();
	await Promise.resolve();
};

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

const textsOf = (node: any): string[] =>
	findByPredicate(node, (candidate) => candidate?.type === CustomText)
		.flatMap((text) =>
			Array.isArray(text.props.children)
				? text.props.children
				: [text.props.children],
		)
		.filter((part): part is string => typeof part === "string");

const ruleFixture: RecurringRule = {
	id: "rule-1",
	classification: "GENERAL",
	type: "DEBIT",
	amount: "500",
	toAmount: null,
	sourceId: "bank",
	destinationSourceId: null,
	categoryId: "food",
	investmentId: null,
	frequency: "WEEKLY",
	dueDay: 15,
	nextDue: 111,
	reason: "Rent",
	createdAt: 1,
	updatedAt: 2,
	sourceName: "Bank",
	sourceCurrencyCode: "INR",
	destinationSourceName: null,
	destinationCurrencyCode: null,
	categoryName: "Food",
	investmentName: null,
};

const seedState = (overrides: Record<number, unknown>): void => {
	let call = 0;
	reactMocks.useState.mockImplementation((initial: any) => {
		call += 1;
		if (call in overrides) return [overrides[call], vi.fn()];
		return [typeof initial === "function" ? initial() : initial, vi.fn()];
	});
};

describe("RecurringScreen", () => {
	beforeEach(() => {
		reactMocks.useEffect.mockReset();
		reactMocks.useState.mockReset();
		reactMocks.useEffect.mockImplementation((effect: () => void) => {
			effect();
		});
		reactMocks.useState.mockImplementation((initial: any) => [
			typeof initial === "function" ? initial() : initial,
			vi.fn(),
		]);
		Object.values(serviceMocks).forEach((mockFn) => mockFn.mockReset());
		Object.values(hookMocks).forEach((mockFn) => mockFn.mockReset());
		Object.values(navigationMocks).forEach((mockFn) => mockFn.mockReset());
		serviceMocks.getRecurringRules.mockResolvedValue([ruleFixture]);
		serviceMocks.getRecurringKindLabel.mockReturnValue("Expense");
		serviceMocks.deleteRecurringRule.mockResolvedValue(undefined);
	});

	it("loads and renders rules with meta lines", async () => {
		seedState({ 1: [ruleFixture] });
		const tree = RecurringScreen({
			navigation: navigationMocks,
		} as any);
		await flush();
		expect(serviceMocks.getRecurringRules).toHaveBeenCalledWith({
			id: "db",
		});
		const list = findByPredicate(
			tree,
			(node) => node?.type === ScreenList,
		)[0];
		expect(list.props.data).toEqual([ruleFixture]);
		expect(list.props.keyExtractor(ruleFixture)).toBe("rule-1");
		const row = list.props.renderItem({ item: ruleFixture });
		const texts = textsOf(row).join("|");
		expect(texts).toContain("Rent");
		expect(texts).toContain("Expense · INR 500");
		expect(texts).toContain("Bank · Food");
		expect(texts).toContain("Every week · Next: date:111");
	});

	it("navigates to the form from edit and the add button", async () => {
		seedState({ 1: [ruleFixture] });
		const tree = RecurringScreen({
			navigation: navigationMocks,
		} as any);
		await flush();
		const list = findByPredicate(
			tree,
			(node) => node?.type === ScreenList,
		)[0];
		const row = list.props.renderItem({ item: ruleFixture });
		const edit = findByPredicate(
			row,
			(node) => node?.props?.label === "Edit",
		)[0];
		edit.props.onPress();
		expect(navigationMocks.navigate).toHaveBeenCalledWith("RecurringForm", {
			recurringId: "rule-1",
		});
		const fab = findByPredicate(
			tree,
			(node) => node?.type === FloatingAddButton,
		)[0];
		fab.props.onPress();
		expect(navigationMocks.navigate).toHaveBeenCalledWith("RecurringForm");
	});

	it("confirms and deletes a rule", async () => {
		seedState({ 1: [ruleFixture] });
		const tree = RecurringScreen({
			navigation: navigationMocks,
		} as any);
		await flush();
		const list = findByPredicate(
			tree,
			(node) => node?.type === ScreenList,
		)[0];
		const row = list.props.renderItem({ item: ruleFixture });
		const deleteButton = findByPredicate(
			row,
			(node) => node?.props?.label === "Delete",
		)[0];
		deleteButton.props.onPress();
		const options = hookMocks.confirm.mock.calls[0]?.[0];
		expect(options.title).toBe("Delete recurring rule?");
		expect(options.message).toBe("Rent");
		options.onConfirm();
		await flush();
		expect(serviceMocks.deleteRecurringRule).toHaveBeenCalledWith(
			{ id: "db" },
			"rule-1",
		);
		expect(hookMocks.refreshData).toHaveBeenCalled();
	});

	it("uses the kind label in the delete dialog when the reason is blank", async () => {
		serviceMocks.getRecurringKindLabel.mockReturnValue("Expense");
		seedState({ 1: [{ ...ruleFixture, reason: "" }] });
		const tree = RecurringScreen({
			navigation: navigationMocks,
		} as any);
		await flush();
		const list = findByPredicate(
			tree,
			(node) => node?.type === ScreenList,
		)[0];
		const row = list.props.renderItem({
			item: { ...ruleFixture, reason: "" },
		});
		findByPredicate(
			row,
			(node) => node?.props?.label === "Delete",
		)[0]?.props?.onPress();
		expect(hookMocks.confirm.mock.calls[0]?.[0]?.message).toBe("Expense");
	});

	it("surfaces delete failures through the dialog", async () => {
		serviceMocks.deleteRecurringRule.mockRejectedValueOnce(
			new Error("cannot"),
		);
		seedState({ 1: [ruleFixture] });
		const tree = RecurringScreen({
			navigation: navigationMocks,
		} as any);
		await flush();
		const list = findByPredicate(
			tree,
			(node) => node?.type === ScreenList,
		)[0];
		const row = list.props.renderItem({ item: ruleFixture });
		findByPredicate(
			row,
			(node) => node?.props?.label === "Delete",
		)[0]?.props?.onPress();
		hookMocks.confirm.mock.calls[0]?.[0]?.onConfirm();
		await flush();
		expect(hookMocks.showMessage).toHaveBeenCalledWith(
			expect.objectContaining({ title: "Unable to delete" }),
		);
	});

	it("surfaces load failures in the error state", async () => {
		serviceMocks.getRecurringRules.mockRejectedValueOnce(
			new Error("load failed"),
		);
		const setters: any[] = [];
		reactMocks.useState.mockImplementation((initial: any) => {
			setters.push(vi.fn());
			return [
				typeof initial === "function" ? initial() : initial,
				setters[setters.length - 1],
			];
		});
		RecurringScreen({ navigation: navigationMocks } as any);
		await flush();
		expect(setters[1]).toHaveBeenCalledWith("load failed");
	});

	it("renders the empty state and load error notice", async () => {
		seedState({ 2: "load failed" });
		const tree = RecurringScreen({
			navigation: navigationMocks,
		} as any);
		await flush();
		const empty = findByPredicate(
			tree,
			(node) =>
				node?.type === EmptyState &&
				node?.props?.icon === "repeat-outline",
		)[0];
		expect(empty.props.title).toBe("No recurring transactions yet");
		const list = findByPredicate(
			tree,
			(node) => node?.type === ScreenList,
		)[0];
		const notice = findByPredicate(
			list.props.ListHeaderComponent,
			(node) => node?.props?.message === "load failed",
		);
		expect(notice).toHaveLength(1);
	});

	it("keeps the row text for transfer and unnamed rules", async () => {
		serviceMocks.getRecurringKindLabel.mockReturnValue("Transfer");
		const transferRule: RecurringRule = {
			...ruleFixture,
			type: "TRANSFER",
			categoryId: null,
			categoryName: null,
			destinationSourceId: "wallet",
			destinationSourceName: "Wallet",
			destinationCurrencyCode: "USD",
			frequency: "MONTHLY",
			reason: "",
			toAmount: "6",
		};
		seedState({ 1: [transferRule] });
		const tree = RecurringScreen({
			navigation: navigationMocks,
		} as any);
		await flush();
		const list = findByPredicate(
			tree,
			(node) => node?.type === ScreenList,
		)[0];
		const row = list.props.renderItem({ item: transferRule });
		const texts = textsOf(row).join("|");
		expect(texts).toContain("Transfer · INR 500 -> USD 6");
		expect(texts).toContain("Bank -> Wallet");
		expect(texts).toContain("Every month · Next: date:111");

		const missingDestination = list.props.renderItem({
			item: { ...transferRule, destinationSourceName: null },
		});
		expect(textsOf(missingDestination).join("|")).toContain("Bank ->");
		const investRule: RecurringRule = {
			...ruleFixture,
			classification: "INVESTMENT",
			categoryId: null,
			categoryName: null,
			investmentId: "fund",
			investmentName: "Fund",
		};
		expect(
			textsOf(list.props.renderItem({ item: investRule })).join("|"),
		).toContain("Bank · Fund");
		expect(
			textsOf(
				list.props.renderItem({
					item: { ...ruleFixture, categoryName: null },
				}),
			).join("|"),
		).toContain("Bank · ");
	});
});

describe("RecurringFormScreen", () => {
	beforeEach(() => {
		reactMocks.useEffect.mockReset();
		reactMocks.useState.mockReset();
		reactMocks.useEffect.mockImplementation((effect: () => void) => {
			effect();
		});
		reactMocks.useState.mockImplementation((initial: any) => [
			typeof initial === "function" ? initial() : initial,
			vi.fn(),
		]);
		Object.values(serviceMocks).forEach((mockFn) => mockFn.mockReset());
		Object.values(hookMocks).forEach((mockFn) => mockFn.mockReset());
		Object.values(navigationMocks).forEach((mockFn) => mockFn.mockReset());
		serviceMocks.getSources.mockResolvedValue([
			{ id: "bank", name: "Bank", currencyCode: "INR" },
		]);
		serviceMocks.getCategories.mockResolvedValue([
			{ id: "food", name: "Food", kind: "EXPENSE" },
		]);
		serviceMocks.getInvestments.mockResolvedValue([
			{ id: "fund", name: "Fund" },
		]);
		serviceMocks.getRecurringRule.mockResolvedValue(null);
		serviceMocks.saveRecurringRule.mockResolvedValue("rule-1");
		serviceMocks.getRecurringKind.mockReturnValue("GENERAL_DEBIT");
	});

	it("renders the expense fields and saves a new rule", async () => {
		seedState({
			4: "bank",
			6: "food",
			11: [{ id: "bank", name: "Bank", currencyCode: "INR" }],
			12: [{ id: "food", name: "Food", kind: "EXPENSE" }],
			13: [{ id: "fund", name: "Fund" }],
		});
		const tree = RecurringFormScreen({
			navigation: navigationMocks,
			route: { key: "k", name: "RecurringForm", params: {} },
		} as any);
		await flush();
		const selects = findByPredicate(
			tree,
			(node) => node?.type === SelectField,
		);
		expect(selects.map((s) => s.props.label)).toEqual([
			"Type",
			"Source",
			"Category",
		]);
		expect(selects[0]?.props?.options).toHaveLength(5);
		expect(selects[1]?.props?.options).toEqual([
			{ label: "Bank", value: "bank", description: "INR" },
		]);
		expect(selects[2]?.props?.options).toEqual([
			{ label: "Food", value: "food", description: "Expense" },
		]);
		expect(
			findByPredicate(tree, (node) => node?.type === DateField),
		).toHaveLength(1);
		const save = findByPredicate(
			tree,
			(node) => node?.props?.label === "Save recurring",
		)[0];
		save.props.onPress();
		await flush();
		expect(serviceMocks.saveRecurringRule).toHaveBeenCalledWith(
			{ id: "db" },
			expect.objectContaining({
				classification: "GENERAL",
				type: "DEBIT",
				frequency: "WEEKLY",
				categoryId: "food",
				sourceId: "bank",
				destinationSourceId: undefined,
				investmentId: undefined,
				toAmount: undefined,
			}),
		);
		expect(hookMocks.refreshData).toHaveBeenCalled();
		expect(navigationMocks.goBack).toHaveBeenCalled();
	});

	it("renders transfer fields and saves with destination", async () => {
		seedState({
			1: "TRANSFER",
			2: "10",
			3: "9.5",
			4: "bank",
			5: "wallet",
		});
		const tree = RecurringFormScreen({
			navigation: navigationMocks,
			route: { key: "k2", name: "RecurringForm", params: {} },
		} as any);
		await flush();
		const labels = findByPredicate(
			tree,
			(node) => node?.type === SelectField || node?.type === TextField,
		).map((field) => field.props.label);
		expect(labels).toContain("Destination source");
		expect(labels).toContain("Received amount (optional)");
		expect(labels).not.toContain("Category");
		findByPredicate(
			tree,
			(node) => node?.props?.label === "Save recurring",
		)[0]?.props?.onPress();
		await flush();
		expect(serviceMocks.saveRecurringRule).toHaveBeenCalledWith(
			{ id: "db" },
			expect.objectContaining({
				type: "TRANSFER",
				toAmount: "9.5",
				destinationSourceId: "wallet",
				categoryId: undefined,
				investmentId: undefined,
			}),
		);
	});

	it("renders the investment select for invest rules", async () => {
		seedState({ 1: "INVESTMENT_CREDIT", 7: "fund" });
		const tree = RecurringFormScreen({
			navigation: navigationMocks,
			route: { key: "k3", name: "RecurringForm", params: {} },
		} as any);
		await flush();
		const labels = findByPredicate(
			tree,
			(node) => node?.type === SelectField,
		).map((field) => field.props.label);
		expect(labels).toContain("Investment");
		expect(labels).not.toContain("Category");
		findByPredicate(
			tree,
			(node) => node?.props?.label === "Save recurring",
		)[0]?.props?.onPress();
		await flush();
		expect(serviceMocks.saveRecurringRule).toHaveBeenCalledWith(
			{ id: "db" },
			expect.objectContaining({
				classification: "INVESTMENT",
				type: "CREDIT",
				investmentId: "fund",
			}),
		);
	});

	it("preloads an existing rule for editing", async () => {
		serviceMocks.getRecurringRule.mockResolvedValue(ruleFixture);
		const setters: any[] = [];
		reactMocks.useState.mockImplementation((initial: any) => {
			setters.push(vi.fn());
			return [
				typeof initial === "function" ? initial() : initial,
				setters[setters.length - 1],
			];
		});
		const tree = RecurringFormScreen({
			navigation: navigationMocks,
			route: {
				key: "k4",
				name: "RecurringForm",
				params: { recurringId: "rule-1" },
			},
		} as any);
		await flush();
		expect(serviceMocks.getRecurringRule).toHaveBeenCalledWith(
			{ id: "db" },
			"rule-1",
		);
		expect(setters[0]).toHaveBeenCalledWith("GENERAL_DEBIT");
		expect(setters[1]).toHaveBeenCalledWith("500");
		expect(setters[7]).toHaveBeenCalledWith(111);
		expect(setters[9]).toHaveBeenCalledWith("Rent");
		expect(
			findByPredicate(
				tree,
				(node) =>
					node?.type === CustomText &&
					node?.props?.children === "Edit recurring",
			),
		).toHaveLength(1);
	});

	it("preloads a transfer rule for editing", async () => {
		serviceMocks.getRecurringRule.mockResolvedValue({
			...ruleFixture,
			type: "TRANSFER",
			categoryId: null,
			categoryName: null,
			destinationSourceId: "wallet",
			destinationSourceName: "Wallet",
			destinationCurrencyCode: "USD",
			toAmount: "6",
		});
		serviceMocks.getRecurringKind.mockReturnValue("TRANSFER");
		const setters: any[] = [];
		reactMocks.useState.mockImplementation((initial: any) => {
			setters.push(vi.fn());
			return [
				typeof initial === "function" ? initial() : initial,
				setters[setters.length - 1],
			];
		});
		RecurringFormScreen({
			navigation: navigationMocks,
			route: {
				key: "k4b",
				name: "RecurringForm",
				params: { recurringId: "rule-t" },
			},
		} as any);
		await flush();
		expect(setters[4]).toHaveBeenCalledWith("wallet");
		expect(setters[5]).toHaveBeenCalledWith("");
		expect(setters[2]).toHaveBeenCalledWith("6");
	});

	it("stays on the form and shows the error when saving fails", async () => {
		serviceMocks.saveRecurringRule.mockRejectedValueOnce(new Error("nope"));
		const setters: any[] = [];
		reactMocks.useState.mockImplementation((initial: any) => {
			setters.push(vi.fn());
			return [
				typeof initial === "function" ? initial() : initial,
				setters[setters.length - 1],
			];
		});
		const tree = RecurringFormScreen({
			navigation: navigationMocks,
			route: { key: "k5", name: "RecurringForm", params: {} },
		} as any);
		await flush();
		findByPredicate(
			tree,
			(node) => node?.props?.label === "Save recurring",
		)[0]?.props?.onPress();
		await flush();
		expect(navigationMocks.goBack).not.toHaveBeenCalled();
		expect(setters[14]).toHaveBeenCalledWith("nope");
		seedState({ 15: "nope" });
		const errored = RecurringFormScreen({
			navigation: navigationMocks,
			route: { key: "k5b", name: "RecurringForm", params: {} },
		} as any);
		expect(
			findByPredicate(errored, (node) => node?.props?.message === "nope"),
		).toHaveLength(1);
	});

	it("changes kind and frequency through the pickers", async () => {
		const setKind = vi.fn();
		const setFrequency = vi.fn();
		let call = 0;
		reactMocks.useState.mockImplementation((initial: any) => {
			call += 1;
			if (call === 1) return [initial, setKind];
			if (call === 9) return [initial, setFrequency];
			return [
				typeof initial === "function" ? initial() : initial,
				vi.fn(),
			];
		});
		const tree = RecurringFormScreen({
			navigation: navigationMocks,
			route: { key: "k6", name: "RecurringForm", params: {} },
		} as any);
		await flush();
		const kindSelect = findByPredicate(
			tree,
			(node) => node?.props?.label === "Type",
		)[0];
		kindSelect.props.onChange("INVESTMENT_DEBIT");
		expect(setKind).toHaveBeenCalledWith("INVESTMENT_DEBIT");
		const segmented = findByPredicate(
			tree,
			(node) => node?.type === SegmentedControl,
		)[0];
		segmented.props.onChange("MONTHLY");
		expect(setFrequency).toHaveBeenCalledWith("MONTHLY");
		segmented.props.onChange("WEEKLY");
		expect(setFrequency).toHaveBeenCalledWith("WEEKLY");
	});

	it("surfaces load errors", async () => {
		serviceMocks.getSources.mockRejectedValueOnce(new Error("load fail"));
		const setters: any[] = [];
		reactMocks.useState.mockImplementation((initial: any) => {
			setters.push(vi.fn());
			return [
				typeof initial === "function" ? initial() : initial,
				setters[setters.length - 1],
			];
		});
		RecurringFormScreen({
			navigation: navigationMocks,
			route: { key: "k7", name: "RecurringForm", params: {} },
		} as any);
		await flush();
		expect(setters[14]).toHaveBeenCalledWith("load fail");
	});
});
