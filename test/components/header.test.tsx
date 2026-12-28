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
vi.mock("@/components/HeaderMenu", () => ({
	default: (props: any) => ({ type: "HeaderMenu", props }),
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

const renderHeader = (): any => {
	const onPressSearch = vi.fn();
	const onPressSettings = vi.fn();
	const tree = Header({ onPressSearch, onPressSettings });
	return { onPressSearch, onPressSettings, tree };
};

describe("Header", () => {
	it("renders the brand and wires both actions", () => {
		const { onPressSearch, onPressSettings, tree } = renderHeader();
		const menu = findByPredicate(tree, (node) =>
			Array.isArray(node?.props?.items),
		)[0];
		const items = menu.props.items as readonly any[];
		expect(items.map((item) => item.label)).toEqual(["Search", "Settings"]);
		expect(items.map((item) => item.icon)).toEqual([
			"search-outline",
			"settings-outline",
		]);
		items[0]?.onPress();
		items[1]?.onPress();
		expect(onPressSearch).toHaveBeenCalled();
		expect(onPressSettings).toHaveBeenCalled();
		const brand = findByPredicate(
			tree,
			(node) => node?.props?.style?.fontWeight === "900",
		)[0];
		expect(brand.props.style.flex).toBe(1);
		expect(brand.props.children).toContain("Purple");
	});
});
