import dateConstants from "@/constants/dateConstants";
import themeConstants from "@/constants/themeConstants";
import THEME_PALETTES, {
	THEME_CHART_COLORS,
} from "@/constants/themePaletteConstants";
import type HeaderIconButtonProps from "@/types/HeaderIconButtonProps";
import type HeaderOptions from "@test/types/HeaderOptions";
import { beforeEach, describe, expect, it, vi } from "vitest";

const reactMocks = vi.hoisted(() => ({
	useCallback: vi.fn((fn: any) => fn),
	useEffect: vi.fn(),
	useLayoutEffect: vi.fn<(effect: () => void) => void>(),
	useMemo: vi.fn((factory: () => unknown) => factory()),
	useState: vi.fn(),
}));

const serviceMocks = vi.hoisted(() => ({
	getExchangeRateRows: vi.fn(),
	getTransactionMinMaxDate: vi.fn(),
	getTransactionRows: vi.fn(),
	getAnalysisSummary: vi.fn(),
	getInvestmentNetAmount: vi.fn(),
	getInvestmentNetLabel: vi.fn(),
	getFyStartMonth: vi.fn(),
	getAnalysisDateRange: vi.fn(),
	getCustomDateRange: vi.fn(),
	shiftAnalysisAnchor: vi.fn(),
	absoluteMoney: vi.fn(),
	addMoney: vi.fn(),
	compareMoney: vi.fn(),
	formatMoney: vi.fn(),
	subtractMoney: vi.fn(),
	sumMoney: vi.fn(),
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
vi.mock("react-native-svg", () => ({
	default: (props: any) => ({ type: "Svg", props }),
	Line: (props: any) => ({ type: "Line", props }),
	Polyline: (props: any) => ({ type: "Polyline", props }),
}));
vi.mock("@/components/TrendLineChart", () => ({
	default: (props: any) => ({ type: "TrendLineChart", props }),
}));

vi.mock("@/components/CustomText", () => ({
	default: (props: any) => ({ type: "CustomText", props }),
}));
vi.mock("@/components/DateField", () => ({
	default: (props: any) => ({ type: "DateField", props }),
}));
vi.mock("@/components/DonutChart", () => ({
	default: (props: any) => ({ type: "DonutChart", props }),
}));
vi.mock("@/components/EmptyState", () => ({
	default: (props: any) => ({ type: "EmptyState", props }),
}));
vi.mock("@/components/GlassCard", () => ({
	default: (props: any) => ({ type: "GlassCard", props }),
}));
vi.mock("@/components/Notice", () => ({
	default: (props: any) => ({ type: "Notice", props }),
}));
vi.mock("@/components/ScreenContainer", () => ({
	default: (props: any) => ({ type: "ScreenContainer", props }),
}));
vi.mock("@/components/SectionHeading", () => ({
	default: (props: any) => ({ type: "SectionHeading", props }),
}));
vi.mock("@/components/SegmentedControl", () => ({
	default: (props: any) => ({ type: "SegmentedControl", props }),
}));

vi.mock("@/hooks/useDatabaseContext", () => ({
	default: () => ({ database: { id: "db" }, dataVersion: 1 }),
}));

vi.mock("@/repositories/financeRepository", () => ({
	default: {
		getExchangeRateRows: serviceMocks.getExchangeRateRows,
		getTransactionMinMaxDate: serviceMocks.getTransactionMinMaxDate,
		getApplicableTransactionRows: serviceMocks.getTransactionRows,
	},
}));
vi.mock("@/services/analysisService", () => ({
	default: {
		getAnalysisSummary: serviceMocks.getAnalysisSummary,
		getInvestmentNetAmount: serviceMocks.getInvestmentNetAmount,
		getInvestmentNetLabel: serviceMocks.getInvestmentNetLabel,
	},
}));
vi.mock("@/services/settingsService", () => ({
	default: { getFyStartMonth: serviceMocks.getFyStartMonth },
}));
vi.mock("@/utils/date", () => ({
	default: {
		formatDate: (value: number) => `date:${value}`,
		formatMonthYear: (date: Date) =>
			date.toLocaleString("en-IN", { month: "long", year: "numeric" }),
		getAnalysisDateRange: serviceMocks.getAnalysisDateRange,
		getCustomDateRange: serviceMocks.getCustomDateRange,
		shiftAnalysisAnchor: serviceMocks.shiftAnalysisAnchor,
	},
}));
vi.mock("@/utils/error", () => ({
	default: (caughtError: unknown) =>
		caughtError instanceof Error ? caughtError.message : "Unknown error",
}));
vi.mock("@/utils/money", async (importOriginal) => ({
	default: {
		...(await importOriginal<typeof import("@/utils/money")>()).default,
		absoluteMoney: serviceMocks.absoluteMoney,
		addMoney: serviceMocks.addMoney,
		compareMoney: serviceMocks.compareMoney,
		formatMoney: serviceMocks.formatMoney,
		subtractMoney: serviceMocks.subtractMoney,
		sumMoney: serviceMocks.sumMoney,
		ZERO_AMOUNT: "0",
	},
}));
vi.mock("@/utils/runAfterRender", () => ({
	default: (fn: () => void) => fn(),
}));

import COLORS from "@/constants/colors";
import AnalysisScreen, {
	HAS_ARROWS,
	formatSignedMoney,
	getChartData,
	getDateRangeLabel,
	getInvestmentColor,
	getMissingRatesMessage,
	getPeriodTitle,
	getSelectedDateRange,
	getSummaryMetrics,
	isShiftNavigationDisabled,
} from "@/screens/AnalysisScreen";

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

describe("AnalysisScreen", () => {
	it.each(themeConstants.THEME_OPTIONS)(
		"keeps eight category colors distinct in $label",
		({ value }) => {
			const summary = {
				categories: Array.from({ length: 8 }, (_unused, index) => ({
					categoryName: `Category ${index}`,
					net: "-1",
				})),
			};
			const chart = getChartData(
				THEME_PALETTES[value].colors,
				summary as any,
				false,
				"CATEGORIES",
				THEME_CHART_COLORS[value],
			);
			expect(chart).toHaveLength(8);
			expect(new Set(chart.map((datum) => datum.color)).size).toBe(8);
		},
	);

	beforeEach(() => {
		reactMocks.useEffect.mockReset();
		reactMocks.useLayoutEffect.mockReset();
		reactMocks.useState.mockReset();
		reactMocks.useEffect.mockImplementation((effect: () => void) => {
			effect();
		});
		reactMocks.useState.mockImplementation((initial: any) => [
			typeof initial === "function" ? initial() : initial,
			vi.fn(),
		]);

		Object.values(serviceMocks).forEach((mockFn) => mockFn.mockReset());
		serviceMocks.getExchangeRateRows.mockResolvedValue([]);
		serviceMocks.getAnalysisDateRange.mockReturnValue({
			start: 1,
			end: 31,
		});
		serviceMocks.getCustomDateRange.mockReturnValue({ start: 5, end: 15 });
		serviceMocks.shiftAnalysisAnchor.mockImplementation(
			(_: any, prev: Date) => prev,
		);
		serviceMocks.getTransactionMinMaxDate.mockResolvedValue({
			minDate: 1,
			maxDate: 31,
		});
		serviceMocks.getTransactionRows.mockResolvedValue([
			{
				id: "t1",
				sourceCurrencyCode: "INR",
				items: [],
				classification: "GENERAL",
				type: "CREDIT",
				categoryId: "c1",
				amount: "100",
				transactionAt: new Date("2024-01-15").getTime(),
			},
		]);
		serviceMocks.getAnalysisSummary.mockResolvedValue({
			missingCurrencies: [],
			totalIncome: "1000",
			totalExpense: "400",
			netProfit: "600",
			categories: [
				{
					categoryId: "c1",
					categoryName: "Food",
					currencyCode: "INR",
					credits: "100",
					debits: "300",
					net: "-200",
					isIncome: false,
				},
			],
			investments: [
				{
					investmentId: "i1",
					investmentName: "MF",
					currencyCode: "INR",
					totalInvested: "500",
					totalRedeemed: "100",
					net: "400",
				},
			],
		});
		serviceMocks.getFyStartMonth.mockResolvedValue(4);
		serviceMocks.getInvestmentNetAmount.mockImplementation(
			(value: string) => value,
		);
		serviceMocks.getInvestmentNetLabel.mockReturnValue("Net");
		serviceMocks.absoluteMoney.mockImplementation((value: string) =>
			value.replace("-", ""),
		);
		serviceMocks.addMoney.mockImplementation((a: string, b: string) =>
			String(Number(a) + Number(b)),
		);
		serviceMocks.compareMoney.mockImplementation(
			(a: string, b: string) => Number(a) - Number(b),
		);
		serviceMocks.formatMoney.mockImplementation(
			(amount: string, currency: string) => `${currency} ${amount}`,
		);
		serviceMocks.subtractMoney.mockImplementation((a: string, b: string) =>
			String(Number(a) - Number(b)),
		);
		serviceMocks.sumMoney.mockReturnValue("400");
	});

	it("renders default summary mode and manages exchange rates only from the header", async () => {
		const navigation = {
			navigate: vi.fn(),
			setOptions:
				vi.fn<
					(options: HeaderOptions<HeaderIconButtonProps>) => void
				>(),
		};
		const anchorSetter = vi.fn();
		const breakdownSetter = vi.fn();
		let stateCall = 0;
		reactMocks.useState.mockImplementation((initial: any) => {
			stateCall += 1;
			if (stateCall === 2)
				return [new Date("2026-01-01T00:00:00.000Z"), anchorSetter];
			if (stateCall === 13) return ["CATEGORIES", breakdownSetter];
			return [
				typeof initial === "function" ? initial() : initial,
				vi.fn(),
			];
		});

		const tree = AnalysisScreen({ navigation } as any);
		await flush();

		expect(serviceMocks.getAnalysisSummary).toHaveBeenCalledWith(
			{ id: "db" },
			{
				dateRange: { start: 1, end: 31 },
				isNativeCurrency: false,
			},
		);
		expect(serviceMocks.getTransactionRows).toHaveBeenCalledWith({
			id: "db",
		});

		const segmented = findByPredicate(
			tree,
			(node) => typeof node?.props?.onChange === "function",
		)[0];
		segmented.props.onChange("YEAR");

		findByPredicate(
			tree,
			(node) =>
				typeof node?.props?.onPress === "function" &&
				Object.prototype.hasOwnProperty.call(
					node?.props ?? {},
					"disabled",
				),
		).forEach((node) => node.props.onPress());
		findByPredicate(
			tree,
			(node) =>
				typeof node?.props?.onPress === "function" &&
				node?.props?.style === undefined,
		).forEach((node) => node.props.onPress());
		expect(JSON.stringify(tree)).not.toContain("Manage exchange rates");
		reactMocks.useLayoutEffect.mock.calls.forEach(([effect]) => effect());
		expect(navigation.setOptions).toHaveBeenCalledOnce();
		const headerActions =
			navigation.setOptions.mock.calls[0]?.[0].headerRight();
		const clockButton = findByPredicate(
			headerActions,
			(node) => node?.props?.accessibilityLabel === "Custom period",
		)[0];
		expect(clockButton?.props.icon).toBe("time-outline");
		expect(clockButton?.props.isActive).toBe(false);
		clockButton?.props.onPress();
		const ratesButton = findByPredicate(
			headerActions,
			(node) =>
				node?.props?.accessibilityLabel === "Manage exchange rates",
		)[0];
		expect(ratesButton?.props.icon).toBe("swap-horizontal-outline");
		ratesButton?.props.onPress();
		const breakdownButton = findByPredicate(
			headerActions,
			(node) =>
				node?.props?.accessibilityLabel === "Show sector breakdown",
		)[0];
		expect(breakdownButton?.props.icon).toBe("grid-outline");
		expect(breakdownButton?.props.isActive).toBe(false);
		breakdownButton?.props.onPress();
		const breakdownUpdater = breakdownSetter.mock.calls[0]?.[0];
		expect(breakdownUpdater("CATEGORIES")).toBe("SECTORS");
		expect(breakdownUpdater("SECTORS")).toBe("CATEGORIES");
		findByPredicate(
			tree,
			(node) =>
				typeof node?.props?.onPress === "function" &&
				node?.props?.label === "Categories",
		)[0]?.props?.onPress();
		findByPredicate(
			tree,
			(node) =>
				typeof node?.props?.onPress === "function" &&
				node?.props?.label === "Investments",
		)[0]?.props?.onPress();
		await flush();

		expect(anchorSetter).toHaveBeenCalled();
		expect(navigation.navigate).toHaveBeenCalledWith("ExchangeRates");
		expect(navigation.navigate).toHaveBeenCalledWith(
			"AnalysisDetails",
			expect.objectContaining({ mode: "CATEGORIES" }),
		);
		expect(navigation.navigate).toHaveBeenCalledWith(
			"AnalysisDetails",
			expect.objectContaining({ mode: "INVESTMENTS" }),
		);

		stateCall = 0;
		reactMocks.useState.mockImplementation((initial: any) => {
			stateCall += 1;
			if (stateCall === 13) return ["SECTORS", breakdownSetter];
			return [
				typeof initial === "function" ? initial() : initial,
				vi.fn(),
			];
		});
		const sectorTree = AnalysisScreen({ navigation } as any);
		await flush();
		findByPredicate(
			sectorTree,
			(node) =>
				typeof node?.props?.onPress === "function" &&
				node?.props?.label === "Sectors",
		)[0]?.props.onPress();
		expect(navigation.navigate).toHaveBeenCalledWith(
			"AnalysisDetails",
			expect.objectContaining({ mode: "SECTORS" }),
		);
		reactMocks.useLayoutEffect.mock.calls.forEach(([effect]) => effect());
		const sectorHeaderActions =
			navigation.setOptions.mock.lastCall?.[0].headerRight();
		const sectorBreakdownButton = findByPredicate(
			sectorHeaderActions,
			(node) =>
				node?.props?.accessibilityLabel === "Show category breakdown",
		)[0];
		expect(sectorBreakdownButton?.props.isActive).toBe(true);
	});

	it("keeps exchange rates in the header when currencies are missing", async () => {
		const navigation = {
			navigate: vi.fn(),
			setOptions:
				vi.fn<
					(options: HeaderOptions<HeaderIconButtonProps>) => void
				>(),
		};
		let stateCall = 0;
		reactMocks.useState.mockImplementation((initial: any) => {
			stateCall += 1;
			if (stateCall === 5) {
				return [
					{
						missingCurrencies: ["USD"],
						totalIncome: "0",
						totalExpense: "0",
						netProfit: "0",
						categories: [],
						investments: [],
						sectors: [],
					},
					vi.fn(),
				];
			}
			return [
				typeof initial === "function" ? initial() : initial,
				vi.fn(),
			];
		});

		const tree = AnalysisScreen({ navigation } as any);
		await flush();

		expect(JSON.stringify(tree)).toContain(
			"Update INR exchange rates for USD",
		);
		expect(JSON.stringify(tree)).not.toContain("Manage exchange rates");
		reactMocks.useLayoutEffect.mock.calls.forEach(([effect]) => effect());
		expect(navigation.setOptions).toHaveBeenCalledOnce();
		const ratesButton = findByPredicate(
			navigation.setOptions.mock.calls[0]?.[0].headerRight(),
			(node) =>
				node?.props?.accessibilityLabel === "Manage exchange rates",
		)[0];
		ratesButton?.props.onPress();
		expect(navigation.navigate).toHaveBeenCalledWith("ExchangeRates");
	});

	it("renders custom period controls when period is CUSTOM", async () => {
		const navigation = {
			navigate: vi.fn(),
			setOptions:
				vi.fn<
					(options: HeaderOptions<HeaderIconButtonProps>) => void
				>(),
		};
		const periodSetter = vi.fn();
		let stateCall = 0;
		reactMocks.useState.mockImplementation((initial: any) => {
			stateCall += 1;
			if (stateCall === 1) return ["CUSTOM", periodSetter];
			if (stateCall === 12) return ["YEAR", vi.fn()];
			return [
				typeof initial === "function" ? initial() : initial,
				vi.fn(),
			];
		});

		const tree = AnalysisScreen({ navigation } as any);
		await flush();

		expect(
			findByPredicate(
				tree,
				(node) =>
					node?.props?.label === "From" ||
					node?.props?.label === "To",
			),
		).toHaveLength(2);
		expect(
			findByPredicate(tree, (node) => node?.type === "SegmentedControl"),
		).toHaveLength(0);

		reactMocks.useLayoutEffect.mock.calls.forEach(([effect]) => effect());
		const clockButton = findByPredicate(
			navigation.setOptions.mock.calls[0]?.[0].headerRight(),
			(node) => node?.props?.accessibilityLabel === "Custom period",
		)[0];
		expect(clockButton?.props.isActive).toBe(true);
		clockButton?.props.onPress();
		expect(periodSetter).toHaveBeenCalledWith("YEAR");
	});

	it("renders ALL period notice with empty analysis and trend states", async () => {
		serviceMocks.getAnalysisSummary.mockResolvedValue({
			missingCurrencies: [],
			totalIncome: "0",
			totalExpense: "0",
			netProfit: "0",
			categories: [],
			investments: [],
			sectors: [],
		});
		serviceMocks.getTransactionRows.mockResolvedValue([]);
		const navigation = { navigate: vi.fn() };
		let stateCall = 0;
		reactMocks.useState.mockImplementation((initial: any) => {
			stateCall += 1;
			if (stateCall === 1) return ["ALL", vi.fn()];
			return [
				typeof initial === "function" ? initial() : initial,
				vi.fn(),
			];
		});

		const tree = AnalysisScreen({ navigation } as any);
		await flush();

		expect(
			findByPredicate(tree, (node) =>
				String(JSON.stringify(node)).includes(
					"Showing every transaction and category stored locally.",
				),
			),
		).toHaveLength(0);
		expect(
			findByPredicate(
				tree,
				(node) => node?.props?.label === "Categories",
			),
		).not.toHaveLength(0);
		expect(
			findByPredicate(
				tree,
				(node) => node?.props?.label === "Investments",
			),
		).not.toHaveLength(0);
		expect(
			findByPredicate(tree, (node) =>
				String(JSON.stringify(node)).includes("Nothing to analyse"),
			),
		).not.toHaveLength(0);
		expect(
			findByPredicate(tree, (node) =>
				String(JSON.stringify(node)).includes("No trend data"),
			),
		).not.toHaveLength(0);
	});

	it("renders the last 12 months title branch", async () => {
		const navigation = { navigate: vi.fn() };
		let stateCall = 0;
		reactMocks.useState.mockImplementation((initial: any) => {
			stateCall += 1;
			if (stateCall === 1) return ["LAST_12M", vi.fn()];
			return [
				typeof initial === "function" ? initial() : initial,
				vi.fn(),
			];
		});

		const tree = AnalysisScreen({ navigation } as any);
		await flush();

		expect(
			findByPredicate(tree, (node) =>
				String(JSON.stringify(node)).includes("Last 12 months"),
			),
		).not.toHaveLength(0);
	});

	it("covers load-error catch branch and period arrow updater callbacks", async () => {
		const navigation = { navigate: vi.fn() };
		serviceMocks.getAnalysisSummary.mockRejectedValueOnce(
			new Error("analysis failed"),
		);

		const anchorSetter = vi.fn((updater: (prev: Date) => Date) => {
			updater(new Date("2026-01-01T00:00:00.000Z"));
		});
		const setError = vi.fn();

		let stateCall = 0;
		reactMocks.useState.mockImplementation((initial: any) => {
			stateCall += 1;
			if (stateCall === 2)
				return [new Date("2026-01-01T00:00:00.000Z"), anchorSetter];
			if (stateCall === 6) return ["", setError];
			return [
				typeof initial === "function" ? initial() : initial,
				vi.fn(),
			];
		});

		const tree = AnalysisScreen({ navigation } as any);
		await flush();
		await flush();

		expect(setError).toHaveBeenCalledWith("analysis failed");

		const arrowButtons = findByPredicate(
			tree,
			(node) =>
				typeof node?.props?.onPress === "function" &&
				Object.prototype.hasOwnProperty.call(
					node?.props ?? {},
					"disabled",
				),
		);
		expect(arrowButtons).toHaveLength(2);
		arrowButtons[0].props.onPress();
		arrowButtons[1].props.onPress();

		expect(serviceMocks.shiftAnalysisAnchor).toHaveBeenCalledWith(
			"MONTH",
			expect.any(Date),
			-1,
			undefined,
			undefined,
			4,
		);
		expect(serviceMocks.shiftAnalysisAnchor).toHaveBeenCalledWith(
			"MONTH",
			expect.any(Date),
			1,
			undefined,
			undefined,
			4,
		);
	});

	it("fetches trends independent of the selected analysis period", async () => {
		const navigation = { navigate: vi.fn() };
		let stateCall = 0;
		reactMocks.useState.mockImplementation((initial: any) => {
			stateCall += 1;
			if (stateCall === 1) return ["YEAR", vi.fn()];
			return [
				typeof initial === "function" ? initial() : initial,
				vi.fn(),
			];
		});

		AnalysisScreen({ navigation } as any);
		await flush();

		expect(serviceMocks.getTransactionRows).toHaveBeenCalledWith({
			id: "db",
		});
		expect(serviceMocks.getTransactionRows).not.toHaveBeenCalledWith(
			expect.anything(),
			expect.anything(),
			expect.anything(),
		);
	});

	it.each([
		{ currencyCode: "INR", rate: null, missing: false },
		{ currencyCode: "USD", rate: "83", missing: false },
		{ currencyCode: "USD", rate: null, missing: true },
	])(
		"renders currency-aware trends for $currencyCode with rate $rate",
		async ({ currencyCode, rate, missing }) => {
			const navigation = { navigate: vi.fn() };
			let stateCall = 0;
			reactMocks.useState.mockImplementation((initial: any) => {
				stateCall += 1;
				if (stateCall === 11)
					return [
						rate ? [{ currencyCode, rateToInr: rate }] : [],
						vi.fn(),
					];
				if (stateCall === 10) {
					return [
						[
							{
								id: "t1",
								sourceCurrencyCode: currencyCode,
								items: [],
								classification: "GENERAL",
								type: "CREDIT",
								categoryId: "c1",
								amount: "100",
								transactionAt: new Date("2024-01-15").getTime(),
							},
						],
						vi.fn(),
					];
				}
				return [
					typeof initial === "function" ? initial() : initial,
					vi.fn(),
				];
			});

			const tree = AnalysisScreen({ navigation } as any);
			await flush();

			expect(
				findByPredicate(
					tree,
					(node) => typeof node?.props?.series !== "undefined",
				),
			).toHaveLength(missing ? 0 : 1);
			expect(
				findByPredicate(
					tree,
					(node) =>
						node?.props?.message ===
						getMissingRatesMessage([currencyCode]),
				),
			).toHaveLength(missing ? 1 : 0);
		},
	);

	it("covers AnalysisScreen helper branches directly", () => {
		const anchorDate = new Date("2026-04-10T00:00:00.000Z");

		expect(HAS_ARROWS).toEqual(["MONTH", "YEAR", "FY"]);
		expect(
			getSelectedDateRange({
				period: "CUSTOM",
				anchorDate,
				customStartAt: 11,
				customEndAt: 22,
				fyStartMonth: 4,
			}),
		).toEqual({ start: 5, end: 15 });
		expect(
			getSelectedDateRange({
				period: "MONTH",
				anchorDate,
				customStartAt: 11,
				customEndAt: 22,
				fyStartMonth: 4,
			}),
		).toEqual({ start: 1, end: 31 });

		expect(getPeriodTitle("MONTH", anchorDate, 4)).toContain("April");
		expect(getPeriodTitle("YEAR", anchorDate, 4)).toBe("2026");
		expect(getPeriodTitle("FY", anchorDate, 4)).toBe("FY 2026–27");
		expect(
			getPeriodTitle("FY", new Date("2026-01-10T00:00:00.000Z"), 4),
		).toBe("FY 2025–26");
		expect(getPeriodTitle("LAST_12M", anchorDate, 4)).toBe(
			"Last 12 months",
		);
		expect(getPeriodTitle("ALL", anchorDate, 4)).toBe("All transactions");
		expect(getPeriodTitle("CUSTOM", anchorDate, 4)).toBe("Custom period");

		expect(formatSignedMoney("20")).toBe("+INR 20");
		expect(formatSignedMoney("0")).toBe("INR 0");
		expect(getInvestmentColor(COLORS, "20")).toBe(COLORS.danger);
		expect(getInvestmentColor(COLORS, "-20")).toBe(COLORS.success);
		expect(getInvestmentColor(COLORS, "0")).toBe(COLORS.text);
		expect(
			isShiftNavigationDisabled("MONTH", anchorDate, -1, undefined, 10),
		).toBe(false);
		expect(
			isShiftNavigationDisabled("MONTH", anchorDate, 1, 1, undefined),
		).toBe(false);
		expect(isShiftNavigationDisabled("MONTH", anchorDate, -1, 1, 10)).toBe(
			true,
		);
		expect(isShiftNavigationDisabled("MONTH", anchorDate, 1, 1, 10)).toBe(
			true,
		);
		expect(getDateRangeLabel({ start: 1, end: 2 })).toBe("date:1 – date:2");
		expect(
			getDateRangeLabel({
				start: dateConstants.ALL_TIME_START,
				end: dateConstants.ALL_TIME_END,
			}),
		).toBe("");
		expect(getMissingRatesMessage(["USD", "EUR"])).toBe(
			"Update INR exchange rates for USD, EUR before analysis can include those transactions.",
		);

		expect(getChartData(COLORS, null, true, "CATEGORIES")).toEqual([]);
		expect(
			getChartData(
				COLORS,
				{
					missingCurrencies: [],
					totalIncome: "0",
					totalExpense: "0",
					netProfit: "0",
					refundNets: [],
					categories: [
						{
							categoryId: "c1",
							categoryName: "Food",
							kind: "EXPENSE",
							currencyCode: "INR",
							credits: "1",
							debits: "2",
							net: "-1",
							isIncome: false,
						},
						{
							categoryId: "c2",
							categoryName: "Zero",
							kind: "EXPENSE",
							currencyCode: "INR",
							credits: "0",
							debits: "0",
							net: "0",
							isIncome: false,
						},
					],
					investments: [],
					sectors: [],
				},
				false,
				"CATEGORIES",
			),
		).toEqual([{ label: "Food", value: 1, color: "#A882FF" }]);

		const fallbackColorData = getChartData(
			COLORS,
			{
				categories: {
					filter: () => ({
						slice: () => ({
							map: (
								mapper: (
									category: any,
									index: number,
								) => unknown,
							) => [
								mapper(
									{
										categoryName: "Fallback",
										net: "1",
									},
									999,
								),
							],
						}),
					}),
				} as any,
			} as any,
			false,
			"CATEGORIES",
		);
		expect(fallbackColorData[0]).toEqual(
			expect.objectContaining({ color: COLORS.primary }),
		);

		const sectorChart = getChartData(
			COLORS,
			{
				sectors: [
					{ sectorId: "s1", sectorName: "Food", net: "-2" },
					{ sectorId: "", sectorName: "", net: "-1" },
				],
			} as any,
			false,
			"SECTORS",
		);
		expect(sectorChart.map((datum) => datum.label)).toEqual([
			"Food",
			"No sector",
		]);

		expect(
			getSummaryMetrics(
				COLORS,
				{
					missingCurrencies: [],
					totalIncome: "100",
					totalExpense: "80",
					netProfit: "20",
					categories: [],
					refundNets: [],
					investments: [],
					sectors: [],
				},
				"-40",
				"40",
				"-20",
			).map((metric) => metric.value)[5],
		).toBe("20.0%");

		expect(
			getSummaryMetrics(
				COLORS,
				{
					missingCurrencies: [],
					totalIncome: "100",
					totalExpense: "80",
					netProfit: "20",
					categories: [],
					refundNets: [],
					investments: [],
					sectors: [],
				},
				"-40",
				"40",
				"-20",
			).map((metric) => metric.label),
		).toEqual([
			"Income",
			"Expenses",
			"Investments",
			"Net",
			"Net after investments",
			"Savings %",
		]);

		expect(getSummaryMetrics(COLORS, null, "0", "0", "0")[5]?.value).toBe(
			"—",
		);

		const negativeSummaryMetrics = getSummaryMetrics(
			COLORS,
			{
				missingCurrencies: [],
				totalIncome: "100",
				totalExpense: "150",
				netProfit: "-50",
				categories: [],
				refundNets: [],
				investments: [],
				sectors: [],
			},
			"-10",
			"10",
			"-60",
		);
		expect(negativeSummaryMetrics[3]?.accent).toBe("danger");
		expect(negativeSummaryMetrics[3]?.color).toBe(COLORS.danger);
		expect(negativeSummaryMetrics[4]?.accent).toBe("danger");
		expect(negativeSummaryMetrics[4]?.color).toBe(COLORS.danger);
		expect(negativeSummaryMetrics[5]?.accent).toBe("danger");
		expect(negativeSummaryMetrics[5]?.color).toBe(COLORS.danger);
		expect(negativeSummaryMetrics[5]?.value).toBe("-50.0%");

		const positiveSummaryMetrics = getSummaryMetrics(
			COLORS,
			{
				missingCurrencies: [],
				totalIncome: "100",
				totalExpense: "50",
				netProfit: "50",
				categories: [],
				refundNets: [],
				investments: [],
				sectors: [],
			},
			"-10",
			"10",
			"30",
		);
		expect(positiveSummaryMetrics[4]?.accent).toBe("success");
		expect(positiveSummaryMetrics[4]?.color).toBe(COLORS.success);
		expect(positiveSummaryMetrics[5]?.accent).toBe("success");
		expect(positiveSummaryMetrics[5]?.color).toBe(COLORS.success);
		expect(positiveSummaryMetrics[5]?.value).toBe("50.0%");
	});

	it.each([undefined, { minDate: null, maxDate: null }])(
		"clears stale date bounds for empty query result %j",
		async (result) => {
			const navigation = { navigate: vi.fn() };
			serviceMocks.getTransactionMinMaxDate.mockResolvedValueOnce(result);

			const setMinTxnDate = vi.fn();
			const setMaxTxnDate = vi.fn();
			let stateCall = 0;
			reactMocks.useState.mockImplementation((initial: any) => {
				stateCall += 1;
				if (stateCall === 8) return [100, setMinTxnDate];
				if (stateCall === 9) return [200, setMaxTxnDate];
				return [
					typeof initial === "function" ? initial() : initial,
					vi.fn(),
				];
			});

			AnalysisScreen({ navigation } as any);
			await flush();

			expect(setMinTxnDate).toHaveBeenCalledWith(undefined);
			expect(setMaxTxnDate).toHaveBeenCalledWith(undefined);
		},
	);

	it("covers disabled arrows, error notice, and donut center fallback", async () => {
		const navigation = { navigate: vi.fn() };

		let stateCall = 0;
		reactMocks.useState.mockImplementation((initial: any) => {
			stateCall += 1;
			if (stateCall === 1) return ["MONTH", vi.fn()];
			if (stateCall === 2)
				return [new Date("2026-01-01T00:00:00.000Z"), vi.fn()];
			if (stateCall === 5) {
				return [
					{
						missingCurrencies: [],
						totalIncome: "100",
						totalExpense: "50",
						netProfit: undefined,
						categories: [
							{
								categoryId: "c1",
								categoryName: "Food",
								currencyCode: "INR",
								credits: "10",
								debits: "20",
								net: "-10",
								isIncome: false,
							},
						],
						investments: [
							{
								investmentId: "i1",
								investmentName: "MF",
								currencyCode: "INR",
								totalInvested: "500",
								totalRedeemed: "100",
								net: "400",
							},
						],
					},
					vi.fn(),
				];
			}
			if (stateCall === 6) return ["manual render error", vi.fn()];
			if (stateCall === 8) return [1, vi.fn()];
			if (stateCall === 9) return [1, vi.fn()];
			return [
				typeof initial === "function" ? initial() : initial,
				vi.fn(),
			];
		});

		const tree = AnalysisScreen({ navigation } as any);
		await flush();

		const arrowButtons = findByPredicate(
			tree,
			(node) =>
				typeof node?.props?.onPress === "function" &&
				Object.prototype.hasOwnProperty.call(
					node?.props ?? {},
					"disabled",
				),
		);
		expect(arrowButtons).toHaveLength(2);
		expect(arrowButtons[0]?.props?.disabled).toBe(true);
		expect(arrowButtons[1]?.props?.disabled).toBe(true);

		expect(
			findByPredicate(
				tree,
				(node) =>
					node?.props?.message === "manual render error" &&
					node?.props?.tone === "danger",
			),
		).not.toHaveLength(0);

		const donut = findByPredicate(
			tree,
			(node) =>
				typeof node?.props?.centerLabel === "string" &&
				Array.isArray(node?.props?.data),
		)[0];
		expect(donut?.props?.centerLabel).toBe("INR 0");
	});
});
