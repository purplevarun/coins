import Ionicons from "@expo/vector-icons/Ionicons";
import { useFocusEffect } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import { useCallback, useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import CustomText from "@/components/CustomText";
import GlassCard from "@/components/GlassCard";
import Header from "@/components/Header";
import MarqueeText from "@/components/MarqueeText";
import Notice from "@/components/Notice";
import ScreenContainer from "@/components/ScreenContainer";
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
	RADIUS,
	SCALE,
	SIZES,
	SPACING,
} = styleConstants;
const { DEFAULT_CURRENCY_CODE } = appConstants;
const { getAnalysisSummary } = analysisService;
const { getRecentTransactions } = transactionService;
const { formatMonthYear, getAnalysisDateRange } = dateUtils;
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
	const [summaryMonth, setSummaryMonth] = useState(() => new Date());

	const getScreenData = useCallback(async (): Promise<void> => {
		const month = new Date();
		try {
			const [loadedSummary, loadedTransactions] = await Promise.all([
				getAnalysisSummary(database, {
					dateRange: getAnalysisDateRange("MONTH", month),
					isNativeCurrency: false,
				}),
				getRecentTransactions(database),
			]);
			setSummary(loadedSummary);
			setSummaryMonth(month);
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
			],
			[
				{
					label: MESSAGES.HOME.CATEGORIES_LABEL,
					icon: "pricetags-outline",
					color: COLORS.warning,
					handlePress: () => navigation.navigate("Categories"),
				},
				{
					label: MESSAGES.HOME.SECTORS_LABEL,
					icon: "grid-outline",
					color: COLORS.periwinkle,
					handlePress: () => navigation.navigate("Sectors"),
				},
			],
			[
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
					label: MESSAGES.HOME.VAULT_LABEL,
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
			<GlassCard>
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
					<MarqueeText
						containerStyle={styles.tileTitleBox}
						style={styles.tileTitle}
					>
						{tile.label}
					</MarqueeText>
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
				<ScreenContainer>
					<Header
						onPressSearch={() =>
							navigation.navigate("GlobalSearch")
						}
						onPressSettings={() => navigation.navigate("Settings")}
					/>
					{error ? <Notice message={error} tone="danger" /> : null}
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
							{`${MESSAGES.HOME.NET_FOR} ${formatMonthYear(summaryMonth)}`}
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
					<View style={styles.grid}>
						{tileRows.map((row, rowIndex) => (
							<View key={rowIndex} style={styles.row}>
								{row.map((tile) => renderTile(tile))}
							</View>
						))}
					</View>
					{recentTransactions.length > 0 ? (
						<View style={styles.recent}>
							<View style={styles.recentHeader}>
								<CustomText style={styles.recentTitle}>
									{MESSAGES.HOME.RECENT}
								</CustomText>
								<Pressable
									accessibilityRole="link"
									hitSlop={SPACING.S12}
									onPress={() =>
										navigation.navigate("Transactions")
									}
									style={({ pressed }) => [
										...getPressableScaleStyle(pressed),
									]}
								>
									<CustomText style={styles.recentLink}>
										{MESSAGES.ANALYSIS.ALL_TRANSACTIONS}
									</CustomText>
								</Pressable>
							</View>
							{recentTransactions.map((transaction) => (
								<TransactionCard
									key={transaction.id}
									onPress={() =>
										navigation.navigate("TransactionForm", {
											transactionId: transaction.id,
										})
									}
									transaction={transaction}
								/>
							))}
						</View>
					) : null}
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
			gap: SPACING.S10,
		},
		row: {
			flexDirection: FLEX.ROW,
			gap: SPACING.S10,
		},
		tileWrapper: {
			flex: FLEX.FILL,
		},
		tile: {
			flexDirection: FLEX.ROW,
			alignItems: ALIGN.CENTER,
			gap: SPACING.S10,
		},
		tileIcon: {
			width: SIZES.S34,
			height: SIZES.S34,
			borderRadius: RADIUS.S12,
			alignItems: ALIGN.CENTER,
			justifyContent: ALIGN.CENTER,
		},
		tileTitle: {
			color: COLORS.text,
			fontSize: FONT_SIZE.S15,
			fontWeight: FONT_WEIGHT.BLACK,
		},
		tileTitleBox: {
			flex: FLEX.FILL,
		},
		recent: {
			gap: SPACING.S10,
		},
		recentHeader: {
			flexDirection: FLEX.ROW,
			alignItems: ALIGN.CENTER,
			justifyContent: ALIGN.SPACE_BETWEEN,
		},
		recentTitle: {
			color: COLORS.text,
			fontSize: FONT_SIZE.S18,
			fontWeight: FONT_WEIGHT.BLACK,
			letterSpacing: LETTER_SPACING.SNUG,
		},
		recentLink: {
			color: COLORS.primary,
			fontSize: FONT_SIZE.S13,
			fontWeight: FONT_WEIGHT.BOLD,
		},
	}),
);

export default HomeScreen;

export { getPressableScaleStyle, getTileIconBackgroundColor };
