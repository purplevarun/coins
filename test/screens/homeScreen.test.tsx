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
	ScrollView: "ScrollView",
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
vi.mock("@/components/EmptyState", () => ({ default: "EmptyState" }));
vi.mock("@/components/SegmentedControl", () => ({
	default: "SegmentedControl",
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

const findTiles = (node: any): any[] =>
	findByPredicate(
		node,
		(candidate) =>
			candidate?.props?.accessibilityRole === "button" &&
			candidate.props.accessibilityHint !== "Opens analysis",
	);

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
const setView = vi.fn();

const renderHome = (
	state: {
		summary?: unknown;
		recentTransactions?: readonly unknown[];
		error?: string;
		view?: string;
	} = {},
): { tree: any; navigation: { navigate: ReturnType<typeof vi.fn> } } => {
	reactMocks.useState
		.mockReturnValueOnce([state.summary ?? null, setSummary])
		.mockReturnValueOnce([
			state.recentTransactions ?? [],
			setRecentTransactions,
		])
		.mockReturnValueOnce([state.error ?? "", setError])
		.mockImplementationOnce((initial: string) => [
			state.view ?? initial,
			setView,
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

	it("loads the last three months' summary and the recent transactions on focus", async () => {
		renderHome();
		await flushPromises();

		expect(navigationMocks.useFocusEffect).toHaveBeenCalledTimes(1);
		expect(serviceMocks.getAnalysisSummary).toHaveBeenCalledWith(
			"database",
			{
				dateRange: {
					start: new Date(2026, 9, 1).getTime(),
					end: new Date(2027, 0, 1).getTime() - 1,
				},
				isNativeCurrency: false,
			},
		);
		expect(serviceMocks.getRecentTransactions).toHaveBeenCalledWith(
			"database",
		);
		expect(setSummary).toHaveBeenCalledWith(summary);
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

	it("shows the net, income and expenses and opens Analysis", () => {
		const { tree, navigation } = renderHome({ summary });
		const hero = findByPredicate(
			tree,
			(node) => node?.props?.accessibilityHint === "Opens analysis",
		)[0];
		const heroText = JSON.stringify(hero);

		expect(heroText).toContain("Net for the last 3 months");
		expect(heroText).toContain("signed:12340");
		expect(heroText).toContain("Income");
		expect(heroText).toContain("₹84,000.00");
		expect(heroText).toContain("Expenses");
		expect(heroText).toContain("₹71,660.00");
		expect(findByType(tree, "Notice")).toHaveLength(0);

		hero.props.onPress();
		expect(navigation.navigate).toHaveBeenCalledWith("Analysis");
	});

	it("shows a negative net with its sign", () => {
		const { tree } = renderHome({
			summary: { ...summary, netProfit: "-500" },
		});

		expect(
			JSON.stringify(
				findByPredicate(
					tree,
					(node) =>
						node?.props?.accessibilityHint === "Opens analysis",
				)[0],
			),
		).toContain("signed:-500");
	});

	it("shows placeholders until the summary has loaded", () => {
		const { tree } = renderHome();
		const heroText = JSON.stringify(
			findByPredicate(
				tree,
				(node) => node?.props?.accessibilityHint === "Opens analysis",
			)[0],
		);

		expect(heroText).toContain("Net for the last 3 months");
		expect(heroText).not.toContain("₹");
		expect(heroText.match(/—/g)).toHaveLength(3);
	});

	it("warns when exchange rates are missing from the totals", () => {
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

	it("opens on the menu and switches to recent transactions", () => {
		const { tree } = renderHome({
			summary,
			recentTransactions: [transaction],
		});
		const control = findByType(tree, "SegmentedControl")[0];

		expect(control.props.options).toEqual([
			{ label: "Menu", value: "MENU" },
			{ label: "Recent", value: "RECENT" },
		]);
		expect(control.props.value).toBe("MENU");
		control.props.onChange("RECENT");
		expect(setView).toHaveBeenCalledWith("RECENT");
		expect(findByType(tree, "TransactionCard")).toHaveLength(0);
		expect(findTiles(tree)).toHaveLength(9);

		const recent = renderHome({
			summary,
			recentTransactions: [transaction],
			view: "RECENT",
		}).tree;
		expect(findByType(recent, "SegmentedControl")[0].props.value).toBe(
			"RECENT",
		);
		expect(findByType(recent, "TransactionCard")).toHaveLength(1);
		expect(findTiles(recent)).toHaveLength(0);
	});

	it("fits five compact recent transactions without scrolling", () => {
		const transactions = ["1", "2", "3", "4", "5"].map((id) => ({ id }));
		const { tree, navigation } = renderHome({
			summary,
			recentTransactions: transactions,
			view: "RECENT",
		});

		expect(findByType(tree, "ScreenContainer")[0].props.isScrollable).toBe(
			false,
		);
		const cards = findByType(tree, "TransactionCard");
		expect(cards.map((card) => card.props.transaction)).toEqual(
			transactions,
		);
		expect(cards.every((card) => card.props.isCompact === true)).toBe(true);
		const list = findByPredicate(
			tree,
			(node) => node?.props?.contentStyle?.paddingVertical === 0,
		)[0];
		expect(
			findByType(tree, "ScrollView")[0].props.contentContainerStyle,
		).toMatchObject({ flexGrow: 1 });
		expect(list.props.style).toEqual({ flexBasis: 280, flexGrow: 5 });
		expect(list.props.contentStyle).toMatchObject({ flex: 1 });
		expect(
			findByPredicate(
				tree,
				(node) =>
					Object.keys(node?.props?.style ?? {}).join() === "flexGrow",
			),
		).toHaveLength(0);

		cards[1].props.onPress();
		expect(navigation.navigate).toHaveBeenCalledWith("TransactionForm", {
			transactionId: "2",
		});
		const link = findByPredicate(
			tree,
			(node) => node?.props?.accessibilityRole === "link",
		)[0];
		expect(JSON.stringify(link)).toContain("All transactions");
		link.props.onPress();
		expect(navigation.navigate).toHaveBeenCalledWith("Transactions");
		expect(findByType(tree, "EmptyState")).toHaveLength(0);
	});

	it("leaves the unused rows empty when there are fewer than five", () => {
		const { tree } = renderHome({
			summary,
			recentTransactions: [transaction, { id: "transaction-2" }],
			view: "RECENT",
		});

		const list = findByPredicate(
			tree,
			(node) => node?.props?.contentStyle?.paddingVertical === 0,
		)[0];
		expect(list.props.style).toEqual({ flexBasis: 112, flexGrow: 2 });
		expect(
			findByPredicate(
				tree,
				(node) =>
					Object.keys(node?.props?.style ?? {}).join() === "flexGrow",
			)[0].props.style,
		).toEqual({ flexGrow: 3 });
	});

	it("explains an empty recent list instead of linking to it", () => {
		const { tree } = renderHome({ summary, view: "RECENT" });

		expect(findByType(tree, "EmptyState")[0].props).toEqual({
			icon: "swap-horizontal-outline",
			message: "Add a general or investment transaction.",
			title: "No transactions found",
		});
		expect(findByType(tree, "TransactionCard")).toHaveLength(0);
		expect(
			findByPredicate(
				tree,
				(node) => node?.props?.accessibilityRole === "link",
			),
		).toHaveLength(0);
	});

	it("reaches every section from a three-column menu that fills the screen", () => {
		const { tree, navigation } = renderHome();

		expect(findByType(tree, "ScreenContainer")[0].props.isScrollable).toBe(
			false,
		);

		const header = findByPredicate(
			tree,
			(node) => typeof node?.props?.onPressSearch === "function",
		)[0];
		header.props.onPressSearch();
		header.props.onPressSettings();
		expect(
			findByPredicate(
				findByType(tree, "ScrollView")[0],
				(node) => typeof node?.props?.onPressSearch === "function",
			),
		).toHaveLength(0);

		expect(findByType(tree, "EmptyState")).toHaveLength(0);
		const tiles = findTiles(tree);
		expect(tiles.map((tile) => tile.props.accessibilityLabel)).toEqual([
			"Transactions",
			"Sources",
			"Categories",
			"Sectors",
			"Investments",
			"Trips",
			"Analysis",
			"Cards",
			"Passwords",
		]);
		const rows = findByPredicate(
			tree,
			(node) =>
				Array.isArray(node?.props?.children) &&
				node.props.children.length > 0 &&
				node.props.children.every((child: any) =>
					tiles.includes(child),
				),
		);
		expect(rows.map((row) => row.props.children.length)).toEqual([3, 3, 3]);
		for (const row of rows) {
			expect(row.props.style).toMatchObject({
				flexBasis: 96,
				flexGrow: 1,
			});
		}
		tiles.forEach((tile) => {
			const card = tile.props.children;
			expect(card.props.style).toEqual({ flex: 1 });
			expect(card.props.contentStyle).toMatchObject({
				flex: 1,
				paddingHorizontal: 8,
			});
			const label = card.props.children.props.children[1];
			expect(label.props).toMatchObject({
				adjustsFontSizeToFit: true,
				children: tile.props.accessibilityLabel,
				numberOfLines: 1,
			});
			expect(label.props.style).toMatchObject({ lineHeight: 16 });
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
			kind: "CARD",
		});
		expect(navigation.navigate).toHaveBeenCalledWith("Vault", {
			kind: "PASSWORD",
		});
		expect(navigation.navigate).toHaveBeenCalledTimes(11);
	});

	it.each([
		["RECENT", 2],
		["MENU", 10],
	])("executes pressable style callbacks in the %s view", (view, count) => {
		const { tree } = renderHome({
			summary,
			recentTransactions: [transaction],
			view,
		});

		const styledPressables = findByPredicate(
			tree,
			(node) => typeof node?.props?.style === "function",
		);
		expect(styledPressables).toHaveLength(count);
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
