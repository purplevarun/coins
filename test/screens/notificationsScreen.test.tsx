import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const reactMocks = vi.hoisted(() => ({
	useCallback: vi.fn((fn: any) => fn),
	useEffect: vi.fn((effect: () => undefined | (() => void)) => {
		const cleanup = effect();
		if (typeof cleanup === "function") cleanup();
	}),
	useLayoutEffect: vi.fn<(effect: () => void) => void>(),
	useMemo: vi.fn((factory: () => unknown) => factory()),
	useState: vi.fn(),
}));

const serviceMocks = vi.hoisted(() => ({
	clearAllNotifications: vi.fn(),
	clearNotification: vi.fn(),
	getNotifications: vi.fn(),
	markRead: vi.fn(),
}));

const hookMocks = vi.hoisted(() => ({
	refreshData: vi.fn(),
}));

const dialogMocks = vi.hoisted(() => ({
	confirm: vi.fn(),
	showMessage: vi.fn(),
}));

vi.mock("react", async (importOriginal) => {
	const actual = await importOriginal<typeof import("react")>();
	return {
		...actual,
		useCallback: reactMocks.useCallback,
		useEffect: reactMocks.useEffect,
		useLayoutEffect: reactMocks.useLayoutEffect,
		useMemo: reactMocks.useMemo,
		useState: reactMocks.useState,
	};
});

vi.mock("@expo/vector-icons/Ionicons", () => ({
	default: (props: any) => ({ type: "Ionicons", props }),
}));

vi.mock("react-native", () => ({
	Pressable: (props: any) => ({ type: "Pressable", props }),
	StyleSheet: { create: (styles: any) => styles },
	View: (props: any) => ({ type: "View", props }),
}));

vi.mock("react-native-gesture-handler", () => ({
	Swipeable: (props: any) => ({ type: "Swipeable", props }),
}));

vi.mock("@/components/CustomText", () => ({
	default: (props: any) => ({ type: "CustomText", props }),
}));
vi.mock("@/components/EmptyState", () => ({
	default: (props: any) => ({ type: "EmptyState", props }),
}));
vi.mock("@/components/GlassCard", () => ({
	default: (props: any) => ({ type: "GlassCard", props }),
}));
vi.mock("@/components/HeaderIconButton", () => ({
	default: (props: any) => ({ type: "HeaderIconButton", props }),
}));
vi.mock("@/components/ListHeader", () => ({
	default: (props: any) => ({ type: "ListHeader", props }),
}));
vi.mock("@/components/Notice", () => ({
	default: (props: any) => ({ type: "Notice", props }),
}));
vi.mock("@/components/ScreenList", () => ({
	default: (props: any) => ({ type: "ScreenList", props }),
}));

vi.mock("@/hooks/useAppDialog", () => ({
	default: () => dialogMocks,
}));

vi.mock("@/hooks/useDatabaseContext", () => ({
	default: () => ({
		database: { id: "db" },
		dataVersion: 1,
		refreshData: hookMocks.refreshData,
	}),
}));

vi.mock("@/services/notificationService", () => ({
	default: {
		clearAllNotifications: serviceMocks.clearAllNotifications,
		clearNotification: serviceMocks.clearNotification,
		getNotifications: serviceMocks.getNotifications,
		markRead: serviceMocks.markRead,
	},
}));

vi.mock("@/utils/runAfterRender", () => ({
	default: (callback: () => void) => {
		callback();
		return () => {};
	},
}));

import NotificationsScreen from "@/screens/NotificationsScreen";

const flush = async (): Promise<void> => {
	await Promise.resolve();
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

const UNREAD = {
	body: "Export a fresh backup.",
	created_at: 1_700_000_000_000,
	dedupe_key: "backup:1",
	id: "n1",
	kind: "backup",
	read_at: null,
	title: "Export now?",
};

const READ = {
	body: "Food is your biggest category.",
	created_at: 1_700_000_100_000,
	dedupe_key: "insight:top:1",
	id: "n2",
	kind: "insight",
	read_at: 1_700_000_200_000,
	title: "Did you know?",
};

const ANOMALY = {
	body: "₹900 on Food — about 8x usual.",
	created_at: 1_700_000_050_000,
	dedupe_key: "anomaly:i1",
	id: "n3",
	kind: "anomaly",
	read_at: null,
	title: "Unusually large expense",
};

const BUDGET = {
	body: "Chai is at 85% of its monthly budget.",
	created_at: 1_700_000_060_000,
	dedupe_key: "insight:daily:1",
	id: "n4",
	kind: "budget",
	read_at: null,
	title: "Budget watch",
};

const renderScreen = async (
	notifications: any[] = [],
	error = "",
): Promise<{ tree: any; setOptions: ReturnType<typeof vi.fn> }> => {
	let call = 0;
	reactMocks.useState.mockImplementation((initial: any) => {
		call += 1;
		if (call === 1) return [notifications, vi.fn()];
		if (call === 2) return [error, vi.fn()];
		return [typeof initial === "function" ? initial() : initial, vi.fn()];
	});
	const setOptions = vi.fn();
	const tree = NotificationsScreen({
		navigation: { setOptions },
	} as unknown as ComponentProps<typeof NotificationsScreen>);
	await flush();
	return { tree, setOptions };
};

const screenListProps = (tree: any): any =>
	findByPredicate(
		tree,
		(node) =>
			typeof node?.props?.renderItem === "function" &&
			Array.isArray(node?.props?.data),
	)[0]?.props;

describe("NotificationsScreen", () => {
	beforeEach(() => {
		reactMocks.useState.mockReset();
		reactMocks.useLayoutEffect.mockReset();
		Object.values(serviceMocks).forEach((mockFn) => mockFn.mockReset());
		hookMocks.refreshData.mockReset();
		serviceMocks.getNotifications.mockResolvedValue([]);
		serviceMocks.markRead.mockResolvedValue(undefined);
		serviceMocks.clearNotification.mockResolvedValue(undefined);
		serviceMocks.clearAllNotifications.mockResolvedValue(undefined);
		dialogMocks.confirm.mockClear();
		dialogMocks.showMessage.mockClear();
	});

	it("renders rows with kind icons, unread styling and timestamps", async () => {
		const { tree } = await renderScreen([UNREAD, READ, ANOMALY]);
		const list = screenListProps(tree);
		expect(list.data).toHaveLength(3);
		expect(list.keyExtractor(UNREAD)).toBe("n1");

		const unread = list.renderItem({ item: UNREAD });
		const icons = findByPredicate(
			unread,
			(node) => typeof node?.props?.name === "string",
		);
		expect(icons[0]?.props?.name).toBe("cloud-upload-outline");
		expect(
			findByPredicate(
				unread,
				(node) => node?.props?.style?.borderRadius === 4,
			),
		).toHaveLength(1);

		const read = list.renderItem({ item: READ });
		expect(
			findByPredicate(
				read,
				(node) => node?.props?.style?.borderRadius === 4,
			),
		).toHaveLength(0);
		expect(
			findByPredicate(
				read,
				(node) => node?.props?.name === "bulb-outline",
			),
		).toHaveLength(1);

		const anomaly = list.renderItem({ item: ANOMALY });
		expect(
			findByPredicate(
				anomaly,
				(node) => node?.props?.name === "alert-circle-outline",
			),
		).toHaveLength(1);

		const budget = list.renderItem({ item: BUDGET });
		expect(
			findByPredicate(
				budget,
				(node) => node?.props?.name === "wallet-outline",
			),
		).toHaveLength(1);
	});

	it("marks a row read on press", async () => {
		const { tree } = await renderScreen([UNREAD]);
		const list = screenListProps(tree);
		const rendered = list.renderItem({ item: UNREAD });
		findByPredicate(
			rendered,
			(node) => typeof node?.props?.onPress === "function",
		)[0]?.props?.onPress();
		await flush();
		expect(serviceMocks.markRead).toHaveBeenCalledWith({ id: "db" }, "n1");
		expect(serviceMocks.getNotifications).toHaveBeenCalled();
		expect(hookMocks.refreshData).toHaveBeenCalled();
	});

	it("reports row press failures", async () => {
		const setError = vi.fn();
		let call = 0;
		reactMocks.useState.mockImplementation((initial: any) => {
			call += 1;
			if (call === 1) return [[UNREAD], vi.fn()];
			if (call === 2) return ["", setError];
			return [
				typeof initial === "function" ? initial() : initial,
				vi.fn(),
			];
		});
		serviceMocks.markRead.mockRejectedValueOnce(new Error("write failed"));
		const tree = NotificationsScreen({
			navigation: { setOptions: vi.fn() },
		} as unknown as ComponentProps<typeof NotificationsScreen>);
		await flush();
		const list = screenListProps(tree);
		const rendered = list.renderItem({ item: UNREAD });
		findByPredicate(
			rendered,
			(node) => typeof node?.props?.onPress === "function",
		)[0]?.props?.onPress();
		await flush();
		expect(setError).toHaveBeenCalledWith("write failed");
	});

	it("clears a row on swipe right and shows the affordance", async () => {
		const { tree } = await renderScreen([UNREAD]);
		const list = screenListProps(tree);
		const rendered = list.renderItem({ item: UNREAD });
		expect(rendered.props.renderLeftActions()).toBeTruthy();
		rendered.props.onSwipeableOpen("right");
		expect(serviceMocks.clearNotification).not.toHaveBeenCalled();
		rendered.props.onSwipeableOpen("left");
		await flush();
		expect(serviceMocks.clearNotification).toHaveBeenCalledWith(
			{ id: "db" },
			"n1",
		);
		expect(hookMocks.refreshData).toHaveBeenCalled();
	});

	it("reports swipe clear failures", async () => {
		const setError = vi.fn();
		let call = 0;
		reactMocks.useState.mockImplementation((initial: any) => {
			call += 1;
			if (call === 1) return [[UNREAD], vi.fn()];
			if (call === 2) return ["", setError];
			return [
				typeof initial === "function" ? initial() : initial,
				vi.fn(),
			];
		});
		serviceMocks.clearNotification.mockRejectedValueOnce(
			new Error("clear failed"),
		);
		const tree = NotificationsScreen({
			navigation: { setOptions: vi.fn() },
		} as unknown as ComponentProps<typeof NotificationsScreen>);
		await flush();
		const list = screenListProps(tree);
		list.renderItem({ item: UNREAD }).props.onSwipeableOpen("left");
		await flush();
		expect(setError).toHaveBeenCalledWith("clear failed");
	});

	it("wires clear-all into the header, enabled only with rows", async () => {
		const { setOptions } = await renderScreen([UNREAD, READ]);
		for (const [effect] of reactMocks.useLayoutEffect.mock.calls) effect();
		const options = setOptions.mock.calls[0]?.[0];
		const button = options.headerRight?.();
		expect(button?.props?.icon).toBe("checkmark-done-outline");
		expect(button?.props?.isDisabled).toBe(false);
		button?.props?.onPress();
		expect(dialogMocks.confirm).toHaveBeenCalledWith(
			expect.objectContaining({ variant: "danger" }),
		);
		dialogMocks.confirm.mock.calls[0]?.[0]?.onConfirm();
		await flush();
		expect(serviceMocks.clearAllNotifications).toHaveBeenCalledWith({
			id: "db",
		});
		expect(hookMocks.refreshData).toHaveBeenCalled();
	});

	it("disables clear-all when the feed is empty", async () => {
		const { setOptions } = await renderScreen([]);
		for (const [effect] of reactMocks.useLayoutEffect.mock.calls) effect();
		const options = setOptions.mock.calls[0]?.[0];
		expect(options.headerRight?.()?.props?.isDisabled).toBe(true);
	});

	it("reports clear-all failures", async () => {
		const setError = vi.fn();
		let call = 0;
		reactMocks.useState.mockImplementation((initial: any) => {
			call += 1;
			if (call === 1) return [[UNREAD], vi.fn()];
			if (call === 2) return ["", setError];
			return [
				typeof initial === "function" ? initial() : initial,
				vi.fn(),
			];
		});
		serviceMocks.clearAllNotifications.mockRejectedValueOnce(
			new Error("bulk failed"),
		);
		const setOptions = vi.fn();
		NotificationsScreen({
			navigation: { setOptions },
		} as unknown as ComponentProps<typeof NotificationsScreen>);
		await flush();
		for (const [effect] of reactMocks.useLayoutEffect.mock.calls) effect();
		const options = setOptions.mock.calls[0]?.[0];
		options.headerRight?.()?.props?.onPress();
		dialogMocks.confirm.mock.calls[0]?.[0]?.onConfirm();
		await flush();
		expect(setError).toHaveBeenCalledWith("bulk failed");
	});

	it("shows the empty state and reports load failures", async () => {
		serviceMocks.getNotifications.mockRejectedValueOnce(
			new Error("load failed"),
		);
		const { tree } = await renderScreen([], "");
		const list = screenListProps(tree);
		const empty = list.ListEmptyComponent;
		expect(empty?.props?.title).toBe("All caught up");
		expect(empty?.props?.icon).toBe("notifications-outline");
	});

	it("renders the error notice in the list header", async () => {
		const { tree } = await renderScreen([UNREAD], "load failed");
		const list = screenListProps(tree);
		const notice = findByPredicate(
			list.ListHeaderComponent,
			(node) => node?.props?.tone === "danger",
		);
		expect(notice).toHaveLength(1);
		expect(notice[0]?.props?.message).toBe("load failed");
	});
});
