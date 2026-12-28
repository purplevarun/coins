import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const reactMocks = vi.hoisted(() => ({
	useEffect: vi.fn(),
	useRef: vi.fn(),
}));

const sheetHost = vi.hoisted(() => ({
	hide: vi.fn(),
	show: vi.fn((_sheet: unknown) => 0),
}));

const backHandlerMocks = vi.hoisted(() => ({
	addEventListener: vi.fn((_event: string, _handler: () => boolean) => ({
		remove: vi.fn(),
	})),
}));

vi.mock("react", async (importOriginal) => {
	const actual = await importOriginal<typeof import("react")>();
	return {
		...actual,
		useEffect: reactMocks.useEffect,
		useRef: reactMocks.useRef,
	};
});

vi.mock("react-native", () => ({
	BackHandler: backHandlerMocks,
	Pressable: "Pressable",
	StyleSheet: { create: (styles: any) => styles },
	View: "View",
}));

vi.mock("@expo/vector-icons/Ionicons", () => ({
	default: "Ionicons",
}));

vi.mock("@/components/CustomText", () => ({
	default: "CustomText",
}));

vi.mock("@/components/HeaderIconButton", () => ({
	default: "HeaderIconButton",
}));

vi.mock("@/hooks/useModalSheet", () => ({ default: () => sheetHost }));

import HeaderMenu from "@/components/HeaderMenu";

const findAllByType = (node: any, type: string, acc: any[] = []): any[] => {
	if (!node) return acc;
	if (Array.isArray(node)) {
		node.forEach((child) => findAllByType(child, type, acc));
		return acc;
	}
	if (node.type === type) acc.push(node);
	if (node.props) {
		Object.values(node.props).forEach((value) =>
			findAllByType(value, type, acc),
		);
	}
	return acc;
};

const openMenu = (): void => {
	reactMocks.useRef.mockReturnValueOnce({ current: 0 });
	const field = HeaderMenu({ items: ITEMS });
	findAllByType(field, "HeaderIconButton")[0].props.onPress();
};

const renderMenuSheet = (): any => {
	const sheet = sheetHost.show.mock.calls.at(-1)?.[0] as ReactElement<any>;
	reactMocks.useEffect.mockImplementationOnce((effect: () => unknown) =>
		effect(),
	);
	return (sheet.type as (props: any) => any)(sheet.props);
};

const ITEMS = [
	{
		icon: "search-outline",
		isActive: true,
		label: "Close search",
		onPress: vi.fn(),
	},
	{
		icon: "trash-outline",
		isDanger: true,
		label: "Delete",
		onPress: vi.fn(),
	},
	{
		icon: "add",
		isDisabled: true,
		label: "Add item",
		onPress: vi.fn(),
	},
] as const;

describe("HeaderMenu", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		sheetHost.show.mockReturnValue(7);
		ITEMS.forEach((item) => item.onPress.mockClear());
	});

	it("renders a dots button that opens the menu sheet", () => {
		reactMocks.useRef.mockReturnValueOnce({ current: 0 });
		const tree = HeaderMenu({ items: ITEMS });
		const button = findAllByType(tree, "HeaderIconButton")[0];
		expect(button.props.icon).toBe("ellipsis-vertical");
		expect(button.props.accessibilityLabel).toBe("Menu");
		button.props.onPress();
		expect(sheetHost.show).toHaveBeenCalledTimes(1);
		const sheetTree = renderMenuSheet();
		const menuItems = findAllByType(sheetTree, "Pressable").filter(
			(node) => node?.props?.accessibilityRole === "menuitem",
		);
		expect(menuItems.map((node) => node.props.accessibilityLabel)).toEqual([
			"Close search",
			"Delete",
			"Add item",
		]);
	});

	it("closes the sheet and runs the action when an item is pressed", () => {
		openMenu();
		const sheetTree = renderMenuSheet();
		const item = findAllByType(sheetTree, "Pressable").find(
			(node) => node?.props?.accessibilityLabel === "Delete",
		);
		item.props.onPress();
		expect(sheetHost.hide).toHaveBeenCalledWith(7);
		expect(ITEMS[1].onPress).toHaveBeenCalledTimes(1);
	});

	it("closes the sheet from the backdrop and the hardware back button", () => {
		openMenu();
		const sheetTree = renderMenuSheet();
		const backdrop = findAllByType(sheetTree, "Pressable").find(
			(node) => node?.props?.accessibilityRole !== "menuitem",
		);
		backdrop.props.onPress();
		expect(sheetHost.hide).toHaveBeenCalledWith(7);
		const onBack = backHandlerMocks.addEventListener.mock.calls[0]?.[1];
		expect(onBack?.()).toBe(true);
		expect(sheetHost.hide).toHaveBeenCalledTimes(2);
	});

	it("marks active items with a check and danger items in red", () => {
		openMenu();
		const sheetTree = renderMenuSheet();
		const checks = findAllByType(sheetTree, "Ionicons").filter(
			(node) => node?.props?.name === "checkmark",
		);
		expect(checks).toHaveLength(1);
		const dangerRow = findAllByType(sheetTree, "Pressable").find(
			(node) => node?.props?.accessibilityLabel === "Delete",
		);
		const dangerText = findAllByType(dangerRow, "CustomText")[0];
		const itemTextStyle = dangerText.props.style as unknown[];
		expect(itemTextStyle).toContainEqual(
			expect.objectContaining({ color: "#FB464C" }),
		);
	});

	it("styles pressed and disabled rows", () => {
		openMenu();
		const sheetTree = renderMenuSheet();
		const menuItems = findAllByType(sheetTree, "Pressable").filter(
			(node) => node?.props?.accessibilityRole === "menuitem",
		);
		const activeItem = menuItems[0];
		const disabledItem = menuItems[2];
		const pressedStyle = activeItem.props.style({ pressed: true });
		expect(pressedStyle[1]).toEqual(
			expect.objectContaining({ backgroundColor: expect.any(String) }),
		);
		expect(pressedStyle[2]).toBeNull();
		const idleStyle = activeItem.props.style({ pressed: false });
		expect(idleStyle[1]).toBe(false);
		const disabledStyle = disabledItem.props.style({ pressed: true });
		expect(disabledStyle[1]).toBe(false);
		expect(disabledStyle[2]).toEqual(
			expect.objectContaining({ opacity: expect.any(Number) }),
		);
	});

	it("hides the open sheet on unmount", () => {
		reactMocks.useRef.mockReturnValueOnce({ current: 9 });
		HeaderMenu({ items: ITEMS });
		const effect = reactMocks.useEffect.mock.calls[0]?.[0] as () =>
			(() => void) | undefined;
		const cleanup = effect();
		cleanup?.();
		expect(sheetHost.hide).toHaveBeenCalledWith(9);
	});

	it("unsubscribes the hardware back handler on sheet unmount", () => {
		openMenu();
		renderMenuSheet();
		const effect = reactMocks.useEffect.mock.calls.at(
			-1,
		)?.[0] as () => () => void;
		effect()();
		const subscription = backHandlerMocks.addEventListener.mock.results.at(
			-1,
		)?.value as { remove: () => void };
		expect(subscription.remove).toHaveBeenCalled();
	});
});
