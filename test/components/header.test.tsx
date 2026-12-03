import { describe, expect, it, vi } from "vitest";

vi.mock("react-native", () => ({
	StyleSheet: { create: (styles: any) => styles },
	View: (props: any) => ({ type: "View", props }),
}));

vi.mock("@expo/vector-icons/Ionicons", () => ({
	default: (props: any) => ({ type: "Ionicons", props }),
}));

vi.mock("@/components/CustomText", () => ({
	default: (props: any) => ({ type: "CustomText", props }),
}));
vi.mock("@/components/HeaderIconButton", () => ({
	default: (props: any) => ({ type: "HeaderIconButton", props }),
}));
vi.mock("@/components/MarqueeText", () => ({
	default: (props: any) => ({ type: "MarqueeText", props }),
}));

import Header from "@/components/Header";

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

const renderHeader = (unreadCount = 0): any => {
	const onPressNotifications = vi.fn();
	const onPressSearch = vi.fn();
	const onPressSettings = vi.fn();
	const tree = Header({
		unreadCount,
		onPressNotifications,
		onPressSearch,
		onPressSettings,
	});
	return { onPressNotifications, onPressSearch, onPressSettings, tree };
};

describe("Header", () => {
	it("renders the brand and wires all three actions", () => {
		const { onPressNotifications, onPressSearch, onPressSettings, tree } =
			renderHeader();
		const buttons = findByPredicate(
			tree,
			(node) => typeof node?.props?.icon === "string",
		);
		expect(buttons).toHaveLength(3);
		expect(
			buttons.map((button) => button.props.accessibilityLabel),
		).toEqual(["Search", "Notifications", "Settings"]);
		buttons[0]?.props.onPress();
		buttons[1]?.props.onPress();
		buttons[2]?.props.onPress();
		expect(onPressSearch).toHaveBeenCalled();
		expect(onPressNotifications).toHaveBeenCalled();
		expect(onPressSettings).toHaveBeenCalled();
		const brand = findByPredicate(
			tree,
			(node) => node?.props?.style?.fontWeight === "900",
		)[0];
		expect(brand.props.style.flex).toBe(1);
		expect(brand.props.children).toContain("Purple");
	});

	it("shows the unread badge over the bell", () => {
		const { tree } = renderHeader(5);
		const badge = findByPredicate(
			tree,
			(node) => node?.props?.children === 5,
		);
		expect(badge).toHaveLength(1);
		expect(badge[0]?.props?.style?.fontSize).toBe(10);
	});

	it("hides the badge when nothing is unread", () => {
		const { tree } = renderHeader(0);
		expect(
			findByPredicate(
				tree,
				(node) => node?.props?.style?.position === "absolute",
			),
		).toHaveLength(0);
	});
});
