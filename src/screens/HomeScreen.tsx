import Ionicons from "@expo/vector-icons/Ionicons";
import { useFocusEffect } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import { Fragment, useCallback, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import CustomText from "@/components/CustomText";
import EmptyState from "@/components/EmptyState";
import GlassCard from "@/components/GlassCard";
import Header from "@/components/Header";
import Notice from "@/components/Notice";
import ScreenContainer from "@/components/ScreenContainer";
import SegmentedControl from "@/components/SegmentedControl";
import TransactionCard from "@/components/TransactionCard";
import appConstants from "@/constants/appConstants";
import MESSAGES from "@/constants/messageConstants";
import styleConstants from "@/constants/styleConstants";
import useDatabaseContext from "@/hooks/useDatabaseContext";
import useTheme from "@/hooks/useTheme";
import useThemedStyles from "@/hooks/useThemedStyles";
import {
	formatSignedMoney,
	getMissingRatesMessage,
} from "@/screens/AnalysisScreen";
import analysisService from "@/services/analysisService";
import transactionService from "@/services/transactionService";
import type AnalysisSummary from "@/types/AnalysisSummary";
import type HomeScreenProps from "@/types/HomeScreenProps";
import type HomeTile from "@/types/HomeTile";
import type Transaction from "@/types/Transaction";
import createThemedStyles from "@/utils/createThemedStyles";
import dateUtils from "@/utils/date";
import getErrorMessage from "@/utils/error";
import moneyUtils from "@/utils/money";
import type { ViewStyle } from "react-native";
const {
	ALIGN,
	BORDER,
	FLEX,
	FONT_SIZE,
	FONT_VARIANT,
	FONT_WEIGHT,
	LETTER_SPACING,
	LINE_HEIGHT,
	RADIUS,
	SCALE,
	SIZES,
	SPACING,
} = styleConstants;
const {
	DEFAULT_CURRENCY_CODE,
	DEFAULT_HOME_VIEW,
	HOME_RECENT_ROW_MIN_HEIGHT,
	HOME_RECENT_TRANSACTION_COUNT,
	HOME_SUMMARY_MONTH_COUNT,
	HOME_TILE_MIN_HEIGHT,
	HOME_VIEW,
	HOME_VIEW_OPTIONS,
} = appConstants;
const { getAnalysisSummary } = analysisService;
const { getRecentTransactions } = transactionService;
const { getRecentMonthsDateRange } = dateUtils;
const { formatMoney } = moneyUtils;

const getPressableScaleStyle = (
	pressed: boolean,
): readonly (ViewStyle | false)[] => [
	pressed && { transform: [{ scale: SCALE.GENTLE }] },
];

const getTileIconBackgroundColor = (color: string): string => `${color}20`;

const HomeScreen = ({ navigation }: HomeScreenProps): React.JSX.Element => {
	const { colors: COLORS } = useTheme();
	const styles = useThemedStyles(themedStyles);
	const { database } = useDatabaseContext();
	const [summary, setSummary] = useState<AnalysisSummary | null>(null);
	const [recentTransactions, setRecentTransactions] = useState<
		readonly Transaction[]
	>([]);
	const [error, setError] = useState("");
	const [view, setView] = useState<string>(DEFAULT_HOME_VIEW);

	const getScreenData = useCallback(async (): Promise<void> => {
		try {
			const [loadedSummary, loadedTransactions] = await Promise.all([
				getAnalysisSummary(database, {
					dateRange: getRecentMonthsDateRange(
						new Date(),
						HOME_SUMMARY_MONTH_COUNT,
					),
					isNativeCurrency: false,
				}),
				getRecentTransactions(database),
			]);
			setSummary(loadedSummary);
			setRecentTransactions(loadedTransactions);
			setError("");
		} catch (caughtError: unknown) {
			setError(getErrorMessage(caughtError));
		}
	}, [database]);

	useFocusEffect(
		useCallback(() => {
			void getScreenData();
		}, [getScreenData]),
	);

	const visibleSummary = summary?.missingCurrencies.length ? null : summary;
	const formatSummaryAmount = (
		amount: string | undefined,
		format: (value: string) => string = (value) =>
			formatMoney(value, DEFAULT_CURRENCY_CODE),
	): string =>
		amount === undefined
			? MESSAGES.HOME.AMOUNT_PLACEHOLDER
			: format(amount);

	const tileRows = useMemo(
		(): readonly (readonly HomeTile[])[] => [
			[
				{
					label: MESSAGES.HOME.TRANSACTIONS_LABEL,
					icon: "swap-horizontal",
					color: COLORS.primary,
					handlePress: () => navigation.navigate("Transactions"),
				},
				{
					label: MESSAGES.HOME.SOURCES_LABEL,
					icon: "wallet-outline",
					color: COLORS.blue,
					handlePress: () => navigation.navigate("Sources"),
				},
				{
					label: MESSAGES.HOME.CATEGORIES_LABEL,
					icon: "pricetags-outline",
					color: COLORS.warning,
					handlePress: () => navigation.navigate("Categories"),
				},
			],
			[
				{
					label: MESSAGES.HOME.SECTORS_LABEL,
					icon: "grid-outline",
					color: COLORS.periwinkle,
					handlePress: () => navigation.navigate("Sectors"),
				},
				{
					label: MESSAGES.HOME.INVESTMENTS_LABEL,
					icon: "trending-up",
					color: COLORS.success,
					handlePress: () => navigation.navigate("Investments"),
				},
				{
					label: MESSAGES.HOME.TRIPS_LABEL,
					icon: "airplane-outline",
					color: COLORS.cyan,
					handlePress: () => navigation.navigate("Trips"),
				},
			],
			[
				{
					label: MESSAGES.HOME.ANALYSIS_LABEL,
					icon: "pie-chart-outline",
					color: COLORS.lavender,
					handlePress: () => navigation.navigate("Analysis"),
				},
				{
					label: MESSAGES.HOME.CARDS_LABEL,
					icon: "card-outline",
					color: COLORS.orange,
					handlePress: () =>
						navigation.navigate("Vault", { kind: "CARD" }),
				},
				{
					label: MESSAGES.HOME.PASSWORDS_LABEL,
					icon: "lock-closed-outline",
					color: COLORS.pink,
					handlePress: () =>
						navigation.navigate("Vault", { kind: "PASSWORD" }),
				},
			],
		],
		[navigation, COLORS],
	);

	const renderTile = (tile: HomeTile): React.JSX.Element => (
		<Pressable
			accessibilityLabel={tile.label}
			accessibilityRole="button"
			key={tile.label}
			onPress={tile.handlePress}
			style={({ pressed }) => [
				styles.tileWrapper,
				...getPressableScaleStyle(pressed),
			]}
		>
			<GlassCard
				contentStyle={styles.tileContent}
				style={styles.tileCard}
			>
				<View style={styles.tile}>
					<View
						style={[
							styles.tileIcon,
							{
								backgroundColor: getTileIconBackgroundColor(
									tile.color,
								),
							},
						]}
					>
						<Ionicons
							color={tile.color}
							name={tile.icon}
							size={20}
						/>
					</View>
					<CustomText
						adjustsFontSizeToFit
						numberOfLines={1}
						style={styles.tileTitle}
					>
						{tile.label}
					</CustomText>
				</View>
			</GlassCard>
		</Pressable>
	);

	return (
		<LinearGradient
			colors={[
				COLORS.background,
				COLORS.backgroundTint,
				COLORS.background,
			]}
			style={styles.background}
		>
			<SafeAreaView
				edges={["top", "left", "right"]}
				style={styles.safeArea}
			>
				<ScreenContainer isScrollable={false}>
					<Header
						onPressSearch={() =>
							navigation.navigate("GlobalSearch")
						}
						onPressSettings={() => navigation.navigate("Settings")}
					/>
					<ScrollView
						contentContainerStyle={styles.content}
						showsVerticalScrollIndicator={false}
						style={styles.scroll}
					>
						{error ? (
							<Notice message={error} tone="danger" />
						) : null}
						<Pressable
							accessibilityHint={MESSAGES.HOME.OPENS_ANALYSIS}
							accessibilityRole="button"
							onPress={() => navigation.navigate("Analysis")}
							style={({ pressed }) => [
								styles.hero,
								...getPressableScaleStyle(pressed),
							]}
						>
							<CustomText style={styles.heroLabel}>
								{`${MESSAGES.HOME.NET_FOR_LAST} ${HOME_SUMMARY_MONTH_COUNT} ${MESSAGES.HOME.MONTHS}`}
							</CustomText>
							<CustomText
								adjustsFontSizeToFit
								numberOfLines={1}
								style={styles.heroAmount}
							>
								{formatSummaryAmount(
									visibleSummary?.netProfit,
									formatSignedMoney,
								)}
							</CustomText>
							<View style={styles.heroInset}>
								<View style={styles.heroMetric}>
									<CustomText style={styles.heroMetricLabel}>
										{MESSAGES.FINANCIAL_METRICS.INCOME}
									</CustomText>
									<CustomText
										adjustsFontSizeToFit
										numberOfLines={1}
										style={[
											styles.heroMetricValue,
											{ color: COLORS.success },
										]}
									>
										{formatSummaryAmount(
											visibleSummary?.totalIncome,
										)}
									</CustomText>
								</View>
								<View style={styles.heroDivider} />
								<View style={styles.heroMetric}>
									<CustomText style={styles.heroMetricLabel}>
										{MESSAGES.FINANCIAL_METRICS.EXPENSES}
									</CustomText>
									<CustomText
										adjustsFontSizeToFit
										numberOfLines={1}
										style={[
											styles.heroMetricValue,
											{ color: COLORS.danger },
										]}
									>
										{formatSummaryAmount(
											visibleSummary?.totalExpense,
										)}
									</CustomText>
								</View>
							</View>
						</Pressable>
						{summary?.missingCurrencies.length ? (
							<Notice
								message={getMissingRatesMessage(
									summary.missingCurrencies,
								)}
								tone="warning"
							/>
						) : null}
						<SegmentedControl
							onChange={setView}
							options={HOME_VIEW_OPTIONS}
							value={view}
						/>
						{view === HOME_VIEW.MENU ? (
							<View style={styles.grid}>
								{tileRows.map((row, rowIndex) => (
									<View key={rowIndex} style={styles.row}>
										{row.map((tile) => renderTile(tile))}
									</View>
								))}
							</View>
						) : recentTransactions.length > 0 ? (
							<View style={styles.recent}>
								<GlassCard
									contentStyle={styles.recentListContent}
									style={{
										flexBasis:
											recentTransactions.length *
											HOME_RECENT_ROW_MIN_HEIGHT,
										flexGrow: recentTransactions.length,
									}}
								>
									{recentTransactions.map(
										(transaction, index) => (
											<Fragment key={transaction.id}>
												{index > 0 ? (
													<View
														style={
															styles.recentDivider
														}
													/>
												) : null}
												<TransactionCard
													isCompact
													onPress={() =>
														navigation.navigate(
															"TransactionForm",
															{
																transactionId:
																	transaction.id,
															},
														)
													}
													transaction={transaction}
												/>
											</Fragment>
										),
									)}
								</GlassCard>
								<Pressable
									accessibilityRole="link"
									hitSlop={SPACING.S12}
									onPress={() =>
										navigation.navigate("Transactions")
									}
									style={({ pressed }) => [
										styles.recentLink,
										...getPressableScaleStyle(pressed),
									]}
								>
									<CustomText style={styles.recentLinkText}>
										{MESSAGES.ANALYSIS.ALL_TRANSACTIONS}
									</CustomText>
								</Pressable>
								{recentTransactions.length <
								HOME_RECENT_TRANSACTION_COUNT ? (
									<View
										style={{
											flexGrow:
												HOME_RECENT_TRANSACTION_COUNT -
												recentTransactions.length,
										}}
									/>
								) : null}
							</View>
						) : (
							<View style={styles.recentEmpty}>
								<EmptyState
									icon="swap-horizontal-outline"
									message={
										MESSAGES.TRANSACTIONS.EMPTY_MESSAGE
									}
									title={MESSAGES.TRANSACTIONS.EMPTY_TITLE}
								/>
							</View>
						)}
					</ScrollView>
				</ScreenContainer>
			</SafeAreaView>
		</LinearGradient>
	);
};

const themedStyles = createThemedStyles((COLORS) =>
	StyleSheet.create({
		background: {
			flex: FLEX.FILL,
		},
		safeArea: {
			flex: FLEX.FILL,
		},
		scroll: {
			marginTop: SPACING.S14,
		},
		content: {
			flexGrow: FLEX.FILL,
			gap: SPACING.S14,
		},
		hero: {
			gap: SPACING.S4,
			padding: SPACING.S16,
			borderWidth: BORDER.THICK,
			borderBottomWidth: BORDER.LIP,
			borderColor: COLORS.black,
			borderRadius: RADIUS.S24,
			backgroundColor: COLORS.primary,
		},
		heroLabel: {
			color: COLORS.onPrimary,
			fontSize: FONT_SIZE.S14,
			fontWeight: FONT_WEIGHT.BOLD,
		},
		heroAmount: {
			color: COLORS.onPrimary,
			fontSize: FONT_SIZE.S36,
			fontVariant: [FONT_VARIANT.TABULAR_NUMS],
			fontWeight: FONT_WEIGHT.BLACK,
			letterSpacing: LETTER_SPACING.TIGHT,
		},
		heroInset: {
			marginTop: SPACING.S8,
			flexDirection: FLEX.ROW,
			alignItems: ALIGN.CENTER,
			gap: SPACING.S12,
			paddingVertical: SPACING.S10,
			paddingHorizontal: SPACING.S14,
			borderWidth: BORDER.THICK,
			borderColor: COLORS.black,
			borderRadius: RADIUS.S16,
			backgroundColor: COLORS.background,
		},
		heroMetric: {
			flex: FLEX.FILL,
			gap: SPACING.S2,
		},
		heroMetricLabel: {
			color: COLORS.textMuted,
			fontSize: FONT_SIZE.S12,
			fontWeight: FONT_WEIGHT.BOLD,
		},
		heroMetricValue: {
			fontSize: FONT_SIZE.S17,
			fontVariant: [FONT_VARIANT.TABULAR_NUMS],
			fontWeight: FONT_WEIGHT.BLACK,
		},
		heroDivider: {
			alignSelf: FLEX.STRETCH,
			width: BORDER.THICK,
			backgroundColor: COLORS.border,
		},
		grid: {
			flexGrow: FLEX.FILL,
			gap: SPACING.S10,
		},
		row: {
			flexBasis: HOME_TILE_MIN_HEIGHT,
			flexGrow: FLEX.FILL,
			flexDirection: FLEX.ROW,
			gap: SPACING.S10,
		},
		tileWrapper: {
			flex: FLEX.FILL,
		},
		tileCard: {
			flex: FLEX.FILL,
		},
		tileContent: {
			flex: FLEX.FILL,
			justifyContent: ALIGN.CENTER,
			paddingVertical: SPACING.S12,
			paddingHorizontal: SPACING.S8,
		},
		tile: {
			alignItems: ALIGN.CENTER,
			gap: SPACING.S6,
		},
		tileIcon: {
			width: SIZES.S34,
			height: SIZES.S34,
			borderRadius: RADIUS.S12,
			alignItems: ALIGN.CENTER,
			justifyContent: ALIGN.CENTER,
		},
		tileTitle: {
			alignSelf: FLEX.STRETCH,
			color: COLORS.text,
			fontSize: FONT_SIZE.S12,
			fontWeight: FONT_WEIGHT.BLACK,
			lineHeight: LINE_HEIGHT.S16,
			textAlign: ALIGN.CENTER,
		},
		recent: {
			flexGrow: FLEX.FILL,
			gap: SPACING.S10,
		},
		recentListContent: {
			flex: FLEX.FILL,
			paddingVertical: SPACING.S0,
			paddingHorizontal: SPACING.S0,
		},
		recentDivider: {
			height: BORDER.THIN,
			backgroundColor: COLORS.border,
		},
		recentEmpty: {
			flexGrow: FLEX.FILL,
			justifyContent: ALIGN.CENTER,
		},
		recentLink: {
			alignSelf: ALIGN.CENTER,
		},
		recentLinkText: {
			color: COLORS.primary,
			fontSize: FONT_SIZE.S13,
			fontWeight: FONT_WEIGHT.BOLD,
		},
	}),
);

export default HomeScreen;

export { getPressableScaleStyle, getTileIconBackgroundColor };
