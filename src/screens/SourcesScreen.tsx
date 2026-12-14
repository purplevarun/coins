import CustomText from "@/components/CustomText";
import type ListItemProps from "@/types/ListItemProps";

import Ionicons from "@expo/vector-icons/Ionicons";
import { useFocusEffect } from "@react-navigation/native";
import Decimal from "decimal.js";
import {
	useCallback,
	useEffect,
	useLayoutEffect,
	useMemo,
	useState,
} from "react";
import { Pressable, StyleSheet, View } from "react-native";

import EmptyState from "@/components/EmptyState";
import FloatingAddButton from "@/components/FloatingAddButton";
import GlassCard from "@/components/GlassCard";
import HeaderIconButton from "@/components/HeaderIconButton";
import ListHeader from "@/components/ListHeader";
import Notice from "@/components/Notice";
import ScreenList from "@/components/ScreenList";
import SearchBar from "@/components/SearchBar";
import SegmentedControl from "@/components/SegmentedControl";
import financeConstants from "@/constants/financeConstants";
import MESSAGES from "@/constants/messageConstants";
import styleConstants from "@/constants/styleConstants";
import useAppDialog from "@/hooks/useAppDialog";
import useDatabaseContext from "@/hooks/useDatabaseContext";
import useTheme from "@/hooks/useTheme";
import useThemedStyles from "@/hooks/useThemedStyles";
import exchangeRateService from "@/services/exchangeRateService";
import settingsService from "@/services/settingsService";
import sourceService from "@/services/sourceService";
import type ExchangeRate from "@/types/ExchangeRate";
import type Source from "@/types/Source";
import type SourcesScreenProps from "@/types/SourcesScreenProps";
import createThemedStyles from "@/utils/createThemedStyles";
import dateUtils from "@/utils/date";
import getErrorMessage from "@/utils/error";
import moneyUtils from "@/utils/money";
const { getExchangeRates } = exchangeRateService;
const { getNativeCurrencyDisplay } = settingsService;
const { getSources, setSourceArchived, validateSource } = sourceService;
const { formatDateTime } = dateUtils;
const { formatMoney } = moneyUtils;

const { SOURCE_FILTER_OPTIONS } = financeConstants;

const isSourceValidated = (source: Source): boolean =>
	source.validatedAt !== null &&
	(source.latestTransactionCreatedAt === null ||
		source.validatedAt >= source.latestTransactionCreatedAt);

const SourcesScreen = ({
	navigation,
	route,
}: SourcesScreenProps): React.JSX.Element => {
	const { colors: COLORS } = useTheme();
	const styles = useThemedStyles(themedStyles);
	const { database, refreshData } = useDatabaseContext();
	const dialog = useAppDialog();
	const [sources, setSources] = useState<readonly Source[]>([]);
	const [isNativeCurrency, setIsNativeCurrency] = useState(true);
	const [exchangeRates, setExchangeRates] = useState<readonly ExchangeRate[]>(
		[],
	);
	const [error, setError] = useState("");
	const [searchVisible, setSearchVisible] = useState(false);
	const [searchQuery, setSearchQuery] = useState("");
	const [searchDebounced, setSearchDebounced] = useState("");
	const [sourceFilter, setSourceFilter] = useState("ALL");

	const getScreenData = useCallback(async (): Promise<void> => {
		try {
			setError("");
			const [nativeCurrency, loadedRates, loadedSources] =
				await Promise.all([
					getNativeCurrencyDisplay(database),
					getExchangeRates(database),
					getSources(database),
				]);
			setIsNativeCurrency(nativeCurrency);
			setExchangeRates(loadedRates);
			setSources(loadedSources);
		} catch (caughtError: unknown) {
			setError(getErrorMessage(caughtError));
		}
	}, [database]);

	useFocusEffect(
		useCallback(() => {
			void getScreenData();
		}, [getScreenData]),
	);

	const routeFilter = route.params?.filter;
	useFocusEffect(
		useCallback(() => {
			if (!routeFilter) return;
			setSourceFilter(routeFilter);
			navigation.setParams({ filter: undefined });
		}, [navigation, routeFilter]),
	);

	useEffect(() => {
		const timer = setTimeout(() => setSearchDebounced(searchQuery), 250);
		return () => clearTimeout(timer);
	}, [searchQuery]);

	useLayoutEffect(() => {
		navigation.setOptions({
			headerRight: () => (
				<View style={styles.headerActions}>
					<HeaderIconButton
						accessibilityLabel={
							MESSAGES.SETTINGS.ARCHIVED_RELATIONS
						}
						icon="archive-outline"
						onPress={() => navigation.navigate("ArchivedRelations")}
					/>
					<HeaderIconButton
						accessibilityLabel={
							searchVisible
								? MESSAGES.COMMON.CLOSE_SEARCH
								: MESSAGES.COMMON.SEARCH
						}
						icon={
							searchVisible ? "close-outline" : "search-outline"
						}
						isActive={searchVisible}
						onPress={() => {
							setSearchVisible((visible) => !visible);
							setSearchQuery("");
							setSearchDebounced("");
						}}
					/>
				</View>
			),
		});
	}, [navigation, searchVisible, styles]);

	const handleValidate = useCallback(
		async (id: string): Promise<void> => {
			try {
				await validateSource(database, id);
				refreshData();
				// Immediately reload so the validated badge appears without
				// needing to navigate away and back
				await getScreenData();
			} catch (caughtError: unknown) {
				dialog.showMessage({
					title: MESSAGES.SOURCES.UNABLE_TO_VALIDATE,
					message: getErrorMessage(caughtError),
					variant: "danger",
				});
			}
		},
		[database, dialog, getScreenData, refreshData],
	);

	const handleArchive = useCallback(
		async (id: string): Promise<void> => {
			try {
				await setSourceArchived(database, id, true);
				refreshData();
				// Archived sources are excluded at the query level, so
				// reloading immediately removes it from view
				await getScreenData();
			} catch (caughtError: unknown) {
				dialog.showMessage({
					title: MESSAGES.COMMON.UNABLE_TO_ARCHIVE,
					message: getErrorMessage(caughtError),
					variant: "danger",
				});
			}
		},
		[database, dialog, getScreenData, refreshData],
	);

	const handleArchivePress = useCallback(
		(id: string, name: string): void => {
			dialog.confirm({
				title: `Archive "${name}"?`,
				message: MESSAGES.COMMON.ARCHIVE_CONFIRM,
				confirmLabel: MESSAGES.COMMON.ARCHIVE,
				variant: "danger",
				onConfirm: () => void handleArchive(id),
			});
		},
		[dialog, handleArchive],
	);

	const rateMap = useMemo((): Map<string, Decimal> => {
		const map = new Map<string, Decimal>();
		for (const rate of exchangeRates) {
			map.set(rate.currencyCode, new Decimal(rate.rateToInr));
		}
		map.set("INR", new Decimal(1));
		return map;
	}, [exchangeRates]);

	const toInr = useCallback(
		(amount: string, currencyCode: string): Decimal => {
			const rate = rateMap.get(currencyCode);
			if (!rate) {
				// Unknown currency rates are excluded from converted totals.
				return new Decimal(0);
			}
			return new Decimal(amount).times(rate);
		},
		[rateMap],
	);

	const listData = useMemo(
		() =>
			[...sources].sort((a, b) =>
				toInr(a.balance, a.currencyCode).comparedTo(
					toInr(b.balance, b.currencyCode),
				),
			),
		[sources, toInr],
	);

	const filteredListData = useMemo(() => {
		const query = searchDebounced.trim().toLowerCase();
		return listData.filter((source) => {
			if (
				sourceFilter !== "ALL" &&
				isSourceValidated(source) !== (sourceFilter === "VALIDATED")
			) {
				return false;
			}
			return source.name.toLowerCase().includes(query);
		});
	}, [listData, searchDebounced, sourceFilter]);

	const renderSourceItem = useCallback(
		({ item: source }: ListItemProps<Source>): React.JSX.Element => {
			const isValidated = isSourceValidated(source);
			return (
				<Pressable
					onPress={() =>
						navigation.navigate("LinkedTransactions", {
							kind: "SOURCE",
							entityId: source.id,
							entityName: source.name,
						})
					}
				>
					<GlassCard accent={isValidated ? "success" : "default"}>
						<View style={styles.row}>
							<View style={styles.iconBox}>
								<Ionicons
									color={COLORS.blue}
									name="wallet-outline"
									size={22}
								/>
							</View>
							<View style={styles.details}>
								<CustomText style={styles.title}>
									{source.name}
								</CustomText>
								<CustomText style={styles.meta}>
									{source.currencyCode}
								</CustomText>
								<CustomText style={styles.amount}>
									{formatMoney(
										source.balance,
										source.currencyCode,
									)}
								</CustomText>
								{!isNativeCurrency &&
								source.currencyCode !== "INR"
									? (() => {
											const inrVal = toInr(
												source.balance,
												source.currencyCode,
											);
											if (inrVal.isZero()) return null;
											const isPositive = inrVal.gte(0);
											return (
												<CustomText
													style={[
														styles.convertedAmount,
														{
															color: isPositive
																? COLORS.success
																: COLORS.danger,
														},
													]}
												>
													{"≈ "}
													{formatMoney(
														inrVal.abs().toFixed(),
														"INR",
													)}
												</CustomText>
											);
										})()
									: null}
								<CustomText style={styles.meta}>
									{source.validatedAt === null
										? "Not validated"
										: `Validated on ${formatDateTime(source.validatedAt)}`}
								</CustomText>
							</View>
						</View>
						<View style={styles.actions}>
							<Pressable
								accessibilityLabel={MESSAGES.COMMON.VALIDATE}
								accessibilityRole="button"
								hitSlop={8}
								onPress={() => void handleValidate(source.id)}
								style={({ pressed }) => [
									styles.actionIcon,
									styles.actionIconSuccess,
									pressed && styles.actionIconPressed,
								]}
							>
								<Ionicons
									color={COLORS.success}
									name="checkmark-done"
									size={17}
								/>
							</Pressable>
							<Pressable
								accessibilityLabel={MESSAGES.COMMON.ARCHIVE}
								accessibilityRole="button"
								hitSlop={8}
								onPress={() =>
									handleArchivePress(source.id, source.name)
								}
								style={({ pressed }) => [
									styles.actionIcon,
									pressed && styles.actionIconPressed,
								]}
							>
								<Ionicons
									color={COLORS.textMuted}
									name="archive-outline"
									size={17}
								/>
							</Pressable>
						</View>
					</GlassCard>
				</Pressable>
			);
		},
		[
			handleArchivePress,
			handleValidate,
			isNativeCurrency,
			navigation,
			toInr,
			styles,
			COLORS,
		],
	);

	const listHeader = useMemo(
		() => (
			<ListHeader>
				<SegmentedControl
					onChange={setSourceFilter}
					options={SOURCE_FILTER_OPTIONS}
					value={sourceFilter}
				/>
				{searchVisible ? (
					<SearchBar
						onChangeText={setSearchQuery}
						placeholder={MESSAGES.SOURCES.SEARCH_PLACEHOLDER}
						value={searchQuery}
					/>
				) : null}
				{error ? <Notice message={error} tone="danger" /> : null}
			</ListHeader>
		),
		[error, searchQuery, searchVisible, sourceFilter],
	);

	const listEmpty = useMemo(() => {
		const isFiltered = sourceFilter !== "ALL" || !!searchDebounced.trim();
		return (
			<EmptyState
				icon={isFiltered ? "filter-outline" : "add-circle-outline"}
				message={
					isFiltered
						? MESSAGES.SOURCES.FILTERED_MESSAGE
						: MESSAGES.SOURCES.EMPTY_MESSAGE
				}
				title={
					isFiltered
						? MESSAGES.SOURCES.NO_MATCHES_TITLE
						: MESSAGES.SOURCES.EMPTY_TITLE
				}
			/>
		);
	}, [searchDebounced, sourceFilter]);

	return (
		<View style={styles.screen}>
			<ScreenList
				ListEmptyComponent={listEmpty}
				ListHeaderComponent={listHeader}
				data={filteredListData}
				extraData={[isNativeCurrency, searchDebounced, sourceFilter]}
				keyExtractor={(source) => source.id}
				renderItem={renderSourceItem}
			/>
			<FloatingAddButton
				onPress={() => navigation.navigate("SourceForm")}
			/>
		</View>
	);
};

const {
	ALIGN,
	BORDER,
	FLEX,
	FONT_SIZE,
	FONT_WEIGHT,
	RADIUS,
	SCALE,
	SIZES,
	SPACING,
} = styleConstants;

const themedStyles = createThemedStyles((COLORS) =>
	StyleSheet.create({
		screen: {
			flex: FLEX.FILL,
			backgroundColor: COLORS.background,
		},
		headerActions: {
			flexDirection: FLEX.ROW,
			alignItems: ALIGN.CENTER,
			gap: SPACING.S8,
		},
		row: {
			flexDirection: FLEX.ROW,
			alignItems: ALIGN.START,
			gap: SPACING.S12,
		},
		iconBox: {
			width: SIZES.S44,
			height: SIZES.S44,
			borderRadius: RADIUS.S15,
			backgroundColor: COLORS.surfaceRaised,
			alignItems: ALIGN.CENTER,
			justifyContent: ALIGN.CENTER,
		},
		details: {
			flex: FLEX.FILL,
			gap: SPACING.S3,
		},
		title: {
			color: COLORS.text,
			fontSize: FONT_SIZE.S16,
			fontWeight: FONT_WEIGHT.BLACK,
		},
		meta: {
			color: COLORS.textMuted,
			fontSize: FONT_SIZE.S12,
		},
		amount: {
			color: COLORS.text,
			fontSize: FONT_SIZE.S15,
			fontWeight: FONT_WEIGHT.BLACK,
			marginTop: SPACING.S3,
		},
		convertedAmount: {
			fontSize: FONT_SIZE.S13,
			fontWeight: FONT_WEIGHT.BLACK,
			marginTop: SPACING.S1,
		},
		actions: {
			marginTop: SPACING.S12,
			flexDirection: FLEX.ROW,
			justifyContent: ALIGN.END,
			gap: SPACING.S8,
		},
		actionIcon: {
			width: SIZES.S34,
			height: SIZES.S34,
			borderRadius: RADIUS.S12,
			alignItems: ALIGN.CENTER,
			justifyContent: ALIGN.CENTER,
			borderWidth: BORDER.THIN,
			borderColor: COLORS.border,
			backgroundColor: COLORS.surfaceRaised,
		},
		actionIconSuccess: {
			borderColor: COLORS.successBorder,
			backgroundColor: COLORS.successMuted,
		},
		actionIconPressed: {
			transform: [{ scale: SCALE.STRONG }],
		},
	}),
);

export default SourcesScreen;
