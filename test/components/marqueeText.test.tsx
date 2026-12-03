import { beforeEach, describe, expect, it, vi } from "vitest";

const reactMocks = vi.hoisted(() => ({
	useEffect: vi.fn(),
	useMemo: vi.fn((factory: () => unknown) => factory()),
	useRef: vi.fn(),
}));

const animatedMocks = vi.hoisted(() => ({
	Value: vi.fn(function (this: unknown, _initial: number) {
		return { setValue: vi.fn() };
	}),
	delay: vi.fn((ms: number) => ms),
	loop: vi.fn(() => ({ start: vi.fn(), stop: vi.fn() })),
	sequence: vi.fn((steps: unknown[]) => steps),
	timing: vi.fn((_value: unknown, config: unknown) => config),
}));

vi.mock("react", async (importOriginal) => {
	const actual = await importOriginal<typeof import("react")>();
	return {
		...actual,
		useEffect: reactMocks.useEffect,
		useMemo: reactMocks.useMemo,
		useRef: reactMocks.useRef,
	};
});

vi.mock("react-native", () => ({
	Animated: { View: "Animated.View", ...animatedMocks },
	ScrollView: "ScrollView",
	StyleSheet: { create: (styles: unknown) => styles },
	View: "View",
}));

vi.mock("@/components/CustomText", () => ({ default: "CustomText" }));

import MarqueeText from "@/components/MarqueeText";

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

const layout = (
	width: number,
): { nativeEvent: { layout: { width: number } } } => ({
	nativeEvent: { layout: { width } },
});

describe("MarqueeText", () => {
	beforeEach(() => {
		reactMocks.useEffect.mockReset();
		reactMocks.useEffect.mockImplementation((effect: () => void) =>
			effect(),
		);
		reactMocks.useRef.mockReset();
		reactMocks.useRef.mockReturnValue({ current: null });
		reactMocks.useMemo.mockClear();
		animatedMocks.loop.mockClear();
	});

	it("wraps the text in a clipped box and scroll track", () => {
		const tree = MarqueeText({
			children: "A very long label",
			containerStyle: { flex: 0 },
			isCentered: true,
			style: { fontSize: 20 },
		});
		const box = findAllByType(tree, "View")[0];
		expect(box.props.onLayout).toBeInstanceOf(Function);
		expect(box.props.style).toEqual(
			expect.arrayContaining([
				expect.objectContaining({ overflow: "hidden" }),
			]),
		);
		const scroll = findAllByType(tree, "ScrollView")[0];
		expect(scroll.props.scrollEnabled).toBe(false);
		expect(scroll.props.contentContainerStyle).toEqual(
			expect.objectContaining({ justifyContent: "center" }),
		);
		const text = findAllByType(tree, "CustomText")[0];
		expect(text.props.numberOfLines).toBe(1);
		expect(text.props.children).toBe("A very long label");
		expect(text.props.style).toEqual(
			expect.arrayContaining([{ fontSize: 20 }]),
		);
	});

	it("leaves the track left-aligned by default", () => {
		const tree = MarqueeText({ children: "x" });
		expect(
			findAllByType(tree, "ScrollView")[0].props.contentContainerStyle,
		).toBeUndefined();
	});

	it("starts the ping-pong animation only when text overflows", () => {
		const tree = MarqueeText({ children: "long text" });
		const box = findAllByType(tree, "View").find(
			(node) => typeof node.props.onLayout === "function",
		);
		const text = findAllByType(tree, "CustomText").find(
			(node) => typeof node.props.onLayout === "function",
		);
		box.props.onLayout(layout(200));
		text.props.onLayout(layout(120));
		expect(animatedMocks.loop).not.toHaveBeenCalled();
		box.props.onLayout(layout(80));
		expect(animatedMocks.loop).toHaveBeenCalledTimes(1);
		const firstAnim = animatedMocks.loop.mock.results[0]?.value as {
			start: () => void;
			stop: () => void;
		};
		expect(firstAnim.start).toHaveBeenCalledOnce();
		box.props.onLayout(layout(90));
		expect(firstAnim.stop).toHaveBeenCalledOnce();
		expect(animatedMocks.loop).toHaveBeenCalledTimes(2);
		const cleanup = (
			reactMocks.useEffect.mock.calls[0]?.[0] as () => unknown
		)() as () => void;
		cleanup();
		expect(
			(
				animatedMocks.loop.mock.results.at(-1)?.value as {
					stop: () => void;
				}
			).stop,
		).toHaveBeenCalledOnce();
	});

	it("reuses seeded marquee state across renders", () => {
		const translateX = { setValue: vi.fn() };
		reactMocks.useRef.mockReturnValueOnce({
			current: { boxWidth: 0, textWidth: 0, translateX },
		});
		const tree = MarqueeText({ children: "x" });
		const text = findAllByType(tree, "CustomText").find(
			(node) => typeof node.props.onLayout === "function",
		);
		const box = findAllByType(tree, "View").find(
			(node) => typeof node.props.onLayout === "function",
		);
		box.props.onLayout(layout(30));
		text.props.onLayout(layout(40));
		expect(animatedMocks.loop).toHaveBeenCalledTimes(1);
		expect(translateX.setValue).toHaveBeenCalledWith(0);
	});

	it("stops nothing on unmount when no animation ran", () => {
		MarqueeText({ children: "x" });
		const cleanup = (
			reactMocks.useEffect.mock.calls[0]?.[0] as () => unknown
		)() as () => void;
		cleanup();
		expect(animatedMocks.loop).not.toHaveBeenCalled();
	});
});
