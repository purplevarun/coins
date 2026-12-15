import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const reactMocks = vi.hoisted(() => ({
	useCallback: vi.fn((callback: unknown) => callback),
	useMemo: vi.fn((factory: () => unknown) => factory()),
	useState: vi.fn(),
}));

const navigationMocks = vi.hoisted(() => ({
	useFocusEffect: vi.fn((callback: () => void) => callback()),
}));

const serviceMocks = vi.hoisted(() => ({
	getAnalysisSummary: vi.fn(),
	getRecentTransactions: vi.fn(),
}));

vi.mock("react", async (importOriginal) => {
	const actual = await importOriginal<typeof import("react")>();
	return {
		...actual,
		useCallback: reactMocks.useCallback,
		useMemo: reactMocks.useMemo,
		useState: reactMocks.useState,
	};
});

vi.mock("@react-navigation/native", () => ({
	useFocusEffect: navigationMocks.useFocusEffect,
}));

vi.mock("@expo/vector-icons/Ionicons", () => ({
	default: (props: any) => ({ type: "Ionicons", props }),
}));

vi.mock("expo-linear-gradient", () => ({
	LinearGradient: (props: any) => ({ type: "LinearGradient", props }),
}));

vi.mock("react-native", () => ({
	Pressable: (props: any) => ({ type: "Pressable", props }),
	StyleSheet: { create: (styles: any) => styles },
	View: (props: any) => ({ type: "View", props }),
}));

vi.mock("react-native-safe-area-context", () => ({
	SafeAreaView: (props: any) => ({ type: "SafeAreaView", props }),
}));

vi.mock("@/components/CustomText", () => ({
	default: (props: any) => ({ type: "CustomText", props }),
}));
vi.mock("@/components/GlassCard", () => ({
	default: (props: any) => ({ type: "GlassCard", props }),
}));
vi.mock("@/components/Header", () => ({
	default: (props: any) => ({ type: "Header", props }),
}));
vi.mock("@/components/MarqueeText", () => ({
	default: (props: any) => ({ type: "MarqueeText", props }),
}));
vi.mock("@/components/Notice", () => ({ default: "Notice" }));
vi.mock("@/components/ScreenContainer", () => ({ default: "ScreenContainer" }));
vi.mock("@/components/TransactionCard", () => ({ default: "TransactionCard" }));
vi.mock("@/hooks/useDatabaseContext", () => ({
	default: () => ({ database: "database" }),
}));
vi.mock("@/screens/AnalysisScreen", () => ({
	formatSignedMoney: (amount: string) => `signed:${amount}`,
	getMissingRatesMessage: (currencies: readonly string[]) =>
		`Missing rates: ${currencies.join(", ")}`,
}));
vi.mock("@/services/analysisService", () => ({
	default: { getAnalysisSummary: serviceMocks.getAnalysisSummary },
}));
vi.mock("@/services/transactionService", () => ({
	default: { getRecentTransactions: serviceMocks.getRecentTransactions },
}));

import HomeScreen, {
	getPressableScaleStyle,
	getTileIconBackgroundColor,
} from "@/screens/HomeScreen";
import dateUtils from "@/utils/date";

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

const findByType = (node: any, type: string): any[] =>
	findByPredicate(node, (candidate) => candidate?.type === type);

const summary = {
	totalIncome: "84000",
	totalExpense: "71660",
	netProfit: "12340",
	missingCurrencies: [],
};

const transaction = { id: "transaction-1" };

const setSummary = vi.fn();
const setRecentTransactions = vi.fn();
const setError = vi.fn();
const setSummaryMonth = vi.fn();

const renderHome = (
	state: {
		summary?: unknown;
		recentTransactions?: readonly unknown[];
		error?: string;
		summaryMonth?: Date;
	} = {},
): { tree: any; navigation: { navigate: ReturnType<typeof vi.fn> } } => {
	reactMocks.useState
		.mockReturnValueOnce([state.summary ?? null, setSummary])
		.mockReturnValueOnce([
			state.recentTransactions ?? [],
			setRecentTransactions,
		])
		.mockReturnValueOnce([state.error ?? "", setError])
		.mockImplementationOnce((initial: () => Date) => [
			state.summaryMonth ?? initial(),
			setSummaryMonth,
		]);
	const navigation = { navigate: vi.fn() };
	return { tree: HomeScreen({ navigation } as any), navigation };
};

const flushPromises = async (): Promise<void> => {
	await Promise.resolve();
	await Promise.resolve();
	await Promise.resolve();
};

describe("HomeScreen", () => {
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date(2026, 11, 15, 10, 30));
		vi.clearAllMocks();
		reactMocks.useState.mockReset();
		serviceMocks.getAnalysisSummary.mockResolvedValue(summary);
		serviceMocks.getRecentTransactions.mockResolvedValue([transaction]);
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it("loads this month's summary and the recent transactions on focus", async () => {
		renderHome();
		await flushPromises();

		expect(navigationMocks.useFocusEffect).toHaveBeenCalledTimes(1);
		expect(serviceMocks.getAnalysisSummary).toHaveBeenCalledWith(
			"database",
			{
				dateRange: dateUtils.getAnalysisDateRange(
					"MONTH",
					new Date(2026, 11, 15),
				),
				isNativeCurrency: false,
			},
		);
		expect(serviceMocks.getRecentTransactions).toHaveBeenCalledWith(
			"database",
		);
		expect(setSummary).toHaveBeenCalledWith(summary);
		expect(setSummaryMonth).toHaveBeenCalledWith(
			new Date(2026, 11, 15, 10, 30),
		);
		expect(setRecentTransactions).toHaveBeenCalledWith([transaction]);
		expect(setError).toHaveBeenCalledWith("");
	});

	it("reports a load failure", async () => {
		serviceMocks.getAnalysisSummary.mockRejectedValue(
			new Error("database is locked"),
		);
		renderHome();
		await flushPromises();

		expect(setError).toHaveBeenCalledWith("database is locked");
		expect(setSummary).not.toHaveBeenCalled();
		expect(setSummaryMonth).not.toHaveBeenCalled();

		vi.clearAllMocks();
		serviceMocks.getAnalysisSummary.mockResolvedValue(summary);
		serviceMocks.getRecentTransactions.mockRejectedValue(
			new Error("no such table"),
		);
		renderHome();
		await flushPromises();
		expect(setError).toHaveBeenCalledExactlyOnceWith("no such table");
		expect(setRecentTransactions).not.toHaveBeenCalled();

		const { tree } = renderHome({ error: "database is locked" });
		expect(findByType(tree, "Notice")[0].props).toEqual({
			message: "database is locked",
			tone: "danger",
		});
	});

	it("shows the month's net, income and expenses and opens Analysis", () => {
		const { tree, navigation } = renderHome({ summary });
		const hero = findByPredicate(
			tree,
			(node) => node?.props?.accessibilityHint === "Opens analysis",
		)[0];
		const heroText = JSON.stringify(hero);

		expect(heroText).toContain("Net for December 2026");
		expect(heroText).toContain("signed:12340");
		expect(heroText).toContain("Income");
		expect(heroText).toContain("₹84,000.00");
		expect(heroText).toContain("Expenses");
		expect(heroText).toContain("₹71,660.00");
		expect(findByType(tree, "Notice")).toHaveLength(0);

		hero.props.onPress();
		expect(navigation.navigate).toHaveBeenCalledWith("Analysis");
	});

	it("labels the hero with the month the totals were loaded for", () => {
		vi.setSystemTime(new Date(2027, 0, 1, 0, 5));
		const { tree } = renderHome({
			summary: { ...summary, netProfit: "-500" },
			summaryMonth: new Date(2026, 11, 31),
		});
		const heroText = JSON.stringify(
			findByPredicate(
				tree,
				(node) => node?.props?.accessibilityHint === "Opens analysis",
			)[0],
		);

		expect(heroText).toContain("Net for December 2026");
		expect(heroText).toContain("signed:-500");
	});

	it("shows placeholders until the summary has loaded", () => {
		const { tree } = renderHome();
		const heroText = JSON.stringify(
			findByPredicate(
				tree,
				(node) => node?.props?.accessibilityHint === "Opens analysis",
			)[0],
		);

		expect(heroText).toContain("Net for December 2026");
		expect(heroText).not.toContain("₹");
		expect(heroText.match(/—/g)).toHaveLength(3);
	});

	it("warns when exchange rates are missing from the month's totals", () => {
		const { tree } = renderHome({
			summary: { ...summary, missingCurrencies: ["USD", "EUR"] },
		});

		expect(findByType(tree, "Notice")[0].props).toEqual({
			message: "Missing rates: USD, EUR",
			tone: "warning",
		});
		const heroText = JSON.stringify(
			findByPredicate(
				tree,
				(node) => node?.props?.accessibilityHint === "Opens analysis",
			)[0],
		);
		expect(heroText).not.toContain("₹");
		expect(heroText).not.toContain("signed:");
		expect(heroText.match(/—/g)).toHaveLength(3);
	});

	it("lists recent transactions with a link to all of them", () => {
		const { tree, navigation } = renderHome({
			summary,
			recentTransactions: [transaction, { id: "transaction-2" }],
		});
		const cards = findByType(tree, "TransactionCard");

		expect(cards).toHaveLength(2);
		expect(cards[0].props.transaction).toBe(transaction);
		cards[1].props.onPress();
		expect(navigation.navigate).toHaveBeenCalledWith("TransactionForm", {
			transactionId: "transaction-2",
		});

		const link = findByPredicate(
			tree,
			(node) => node?.props?.accessibilityRole === "link",
		)[0];
		expect(JSON.stringify(link)).toContain("All transactions");
		link.props.onPress();
		expect(navigation.navigate).toHaveBeenCalledWith("Transactions");
		expect(JSON.stringify(tree)).toContain("Recent");
	});

	it("hides the recent section when there are no transactions", () => {
		const { tree } = renderHome({ summary });

		expect(findByType(tree, "TransactionCard")).toHaveLength(0);
		expect(
			findByPredicate(
				tree,
				(node) => node?.props?.accessibilityRole === "link",
			),
		).toHaveLength(0);
		expect(JSON.stringify(tree)).not.toContain("Recent");
	});

	it("scrolls, and keeps every section reachable from its tile", () => {
		const { tree, navigation } = renderHome();

		expect(
			findByType(tree, "ScreenContainer")[0].props.isScrollable,
		).toBeUndefined();

		const header = findByPredicate(
			tree,
			(node) => typeof node?.props?.onPressSearch === "function",
		)[0];
		header.props.onPressSearch();
		header.props.onPressSettings();

		const tiles = findByPredicate(
			tree,
			(node) =>
				node?.props?.accessibilityRole === "button" &&
				node.props.accessibilityHint !== "Opens analysis",
		);
		expect(tiles.map((tile) => tile.props.accessibilityLabel)).toEqual([
			"Transactions",
			"Sources",
			"Categories",
			"Sectors",
			"Investments",
			"Trips",
			"Analysis",
			"Vault",
		]);
		tiles.forEach((tile) => {
			const content = tile.props.children.props.children;
			expect(content.props.style).not.toHaveProperty("flexDirection");
			expect(content.props.children[1].props.containerStyle).toEqual({
				flex: 0,
				alignSelf: "stretch",
			});
			tile.props.onPress();
		});

		expect(navigation.navigate).toHaveBeenCalledWith("GlobalSearch");
		expect(navigation.navigate).toHaveBeenCalledWith("Settings");
		expect(navigation.navigate).toHaveBeenCalledWith("Transactions");
		expect(navigation.navigate).toHaveBeenCalledWith("Sources");
		expect(navigation.navigate).toHaveBeenCalledWith("Categories");
		expect(navigation.navigate).toHaveBeenCalledWith("Sectors");
		expect(navigation.navigate).toHaveBeenCalledWith("Investments");
		expect(navigation.navigate).toHaveBeenCalledWith("Trips");
		expect(navigation.navigate).toHaveBeenCalledWith("Analysis");
		expect(navigation.navigate).toHaveBeenCalledWith("Vault", {
			kind: "PASSWORD",
		});
		expect(navigation.navigate).toHaveBeenCalledTimes(10);
	});

	it("executes pressable style callbacks", () => {
		const { tree } = renderHome({
			summary,
			recentTransactions: [transaction],
		});

		const styledPressables = findByPredicate(
			tree,
			(node) => typeof node?.props?.style === "function",
		);
		expect(styledPressables).toHaveLength(10);
		styledPressables.forEach((node) => {
			expect(Array.isArray(node.props.style({ pressed: true }))).toBe(
				true,
			);
			expect(Array.isArray(node.props.style({ pressed: false }))).toBe(
				true,
			);
		});
	});

	it("covers HomeScreen helper metadata directly", () => {
		expect(getPressableScaleStyle(true)).toEqual([
			{ transform: [{ scale: 0.98 }] },
		]);
		expect(getPressableScaleStyle(false)).toEqual([false]);
		expect(getTileIconBackgroundColor("#123456")).toBe("#12345620");
	});
});
