import type TestAsyncFunction from "@test/types/TestAsyncFunction";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const stateSetters = vi.hoisted(() => ({
	setDataVersion: vi.fn(),
}));

const reactMocks = vi.hoisted(() => ({
	useState: vi.fn((initial: unknown) => [
		initial,
		stateSetters.setDataVersion,
	]),
	useEffect: vi.fn(),
}));

const lifecycleMocks = vi.hoisted(() => ({
	addEventListener:
		vi.fn<typeof import("react-native").AppState.addEventListener>(),
	remove: vi.fn(),
	vacuum: vi.fn<TestAsyncFunction>().mockResolvedValue(undefined),
	runDueRecurring: vi.fn<TestAsyncFunction>().mockResolvedValue(0),
}));

vi.mock("react-native", () => ({
	AppState: { addEventListener: lifecycleMocks.addEventListener },
	StyleSheet: { create: (styles: any) => styles },
	View: (props: any) => ({ type: "View", props }),
}));

vi.mock("@/components/Notice", () => ({
	default: (props: any) => ({ type: "Notice", props }),
}));

vi.mock("@/database/initializeDatabase", () => ({
	vacuumDatabase: lifecycleMocks.vacuum,
}));

vi.mock("@/services/recurringService", () => ({
	default: { runDueRecurring: lifecycleMocks.runDueRecurring },
}));

vi.mock("react", async (importOriginal) => {
	const actual = await importOriginal<typeof import("react")>();
	return {
		...actual,
		useState: reactMocks.useState,
		useEffect: reactMocks.useEffect,
	};
});

vi.mock("@/providers/DatabaseContext", () => ({
	default: {
		Provider: ({ value, children }: any) => ({
			props: { value, children },
		}),
	},
}));

import DatabaseProvider from "@/providers/DatabaseProvider";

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

describe("DatabaseProvider", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		lifecycleMocks.vacuum.mockReset().mockResolvedValue(undefined);
		lifecycleMocks.runDueRecurring.mockReset().mockResolvedValue(0);
		lifecycleMocks.addEventListener.mockReturnValue({
			remove: lifecycleMocks.remove,
		});
		reactMocks.useState.mockImplementation((initial: unknown) => [
			initial,
			stateSetters.setDataVersion,
		]);
	});
	afterEach(() => vi.restoreAllMocks());

	it("provides the database and refreshData behavior", () => {
		const database = { name: "db" };

		const element = DatabaseProvider({
			children: null,
			database,
		} as any) as any;
		const value = element.props.value;

		value.refreshData();
		expect(stateSetters.setDataVersion).toHaveBeenCalledWith(
			expect.any(Function),
		);
		const incrementVersion = stateSetters.setDataVersion.mock
			.calls[0]?.[0] as (currentVersion: number) => number;
		expect(incrementVersion(2)).toBe(3);
		expect(value.database).toBe(database);
	});

	it("compacts on mount and foreground, handles failures, and removes its listener", async () => {
		const database = { name: "db" };
		const warn = vi
			.spyOn(console, "warn")
			.mockImplementation(() => undefined);
		await DatabaseProvider({ children: null, database } as any);
		const effect = reactMocks.useEffect.mock
			.calls[0]?.[0] as () => () => void;
		const cleanup = effect();
		expect(lifecycleMocks.vacuum).toHaveBeenCalledWith(database);
		expect(lifecycleMocks.addEventListener).toHaveBeenCalledWith(
			"change",
			expect.any(Function),
		);
		const listener = lifecycleMocks.addEventListener.mock.calls[0]?.[1];
		listener?.("background");
		listener?.("inactive");
		expect(lifecycleMocks.vacuum).toHaveBeenCalledTimes(1);
		expect(lifecycleMocks.runDueRecurring).toHaveBeenCalledTimes(1);
		listener?.("active");
		expect(lifecycleMocks.vacuum).toHaveBeenCalledTimes(2);
		expect(lifecycleMocks.runDueRecurring).toHaveBeenCalledTimes(2);
		expect(warn).not.toHaveBeenCalled();
		const failure = new Error("database busy");
		lifecycleMocks.vacuum.mockRejectedValueOnce(failure);
		listener?.("active");
		await Promise.resolve();
		await Promise.resolve();
		expect(warn).toHaveBeenCalledWith(
			"Database compaction failed.",
			failure,
		);
		listener?.("active");
		expect(lifecycleMocks.vacuum).toHaveBeenCalledTimes(4);
		expect(lifecycleMocks.runDueRecurring).toHaveBeenCalledTimes(4);
		cleanup();
		expect(lifecycleMocks.remove).toHaveBeenCalledOnce();
	});

	it("shows the added-count notice and refreshes when due rules run", async () => {
		const setNotice = vi.fn();
		let call = 0;
		reactMocks.useState.mockImplementation((initial: unknown) => {
			call += 1;
			if (call === 2) return [initial, setNotice];
			return [initial, stateSetters.setDataVersion];
		});
		lifecycleMocks.runDueRecurring.mockResolvedValue(2);
		const database = { name: "db" };
		void DatabaseProvider({
			children: null,
			database,
		} as any);
		const effect = reactMocks.useEffect.mock
			.calls[0]?.[0] as () => () => void;
		effect();
		await Promise.resolve();
		await Promise.resolve();
		expect(lifecycleMocks.runDueRecurring).toHaveBeenCalledWith(database);
		expect(setNotice).toHaveBeenCalledWith("Added 2 recurring trxns");
		expect(stateSetters.setDataVersion).toHaveBeenCalled();
		const bumpVersion = stateSetters.setDataVersion.mock.calls[0]?.[0] as (
			currentVersion: number,
		) => number;
		expect(bumpVersion(4)).toBe(5);
		const noticeEffect = reactMocks.useEffect.mock
			.calls[1]?.[0] as () => () => void;
		expect(noticeEffect()).toBeUndefined();
	});

	it("hides the notice on a timer and swallows run failures", async () => {
		vi.useFakeTimers();
		const setNotice = vi.fn();
		let call = 0;
		reactMocks.useState.mockImplementation((initial: unknown) => {
			call += 1;
			if (call === 2) return ["Added 1 recurring trxns", setNotice];
			return [initial, stateSetters.setDataVersion];
		});
		const warn = vi
			.spyOn(console, "warn")
			.mockImplementation(() => undefined);
		lifecycleMocks.runDueRecurring.mockRejectedValueOnce(
			new Error("run failed"),
		);
		const element = DatabaseProvider({
			children: null,
			database: {},
		} as any) as any;
		const runEffect = reactMocks.useEffect.mock.calls[0]?.[0] as () => void;
		runEffect();
		await Promise.resolve();
		await Promise.resolve();
		expect(warn).toHaveBeenCalledWith(
			"Recurring transaction check failed.",
			expect.any(Error),
		);
		const noticeEffect = reactMocks.useEffect.mock
			.calls[1]?.[0] as () => () => void;
		const cleanup = noticeEffect();
		vi.advanceTimersByTime(4000);
		expect(setNotice).toHaveBeenCalledWith("");
		cleanup();
		expect(
			findByPredicate(
				element.props.children,
				(node) => node?.props?.message === "Added 1 recurring trxns",
			),
		).toHaveLength(1);
		vi.useRealTimers();
	});
});
