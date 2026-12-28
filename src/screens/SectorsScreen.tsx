import CustomText from "@/components/CustomText";
import type ListItemProps from "@/types/ListItemProps";

import Ionicons from "@expo/vector-icons/Ionicons";
import { useFocusEffect } from "@react-navigation/native";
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
import HeaderMenu from "@/components/HeaderMenu";
import ListHeader from "@/components/ListHeader";
import Notice from "@/components/Notice";
import ScreenList from "@/components/ScreenList";
import SearchBar from "@/components/SearchBar";
import appConstants from "@/constants/appConstants";
import MESSAGES from "@/constants/messageConstants";
import styleConstants from "@/constants/styleConstants";
import useAppDialog from "@/hooks/useAppDialog";
import useDatabaseContext from "@/hooks/useDatabaseContext";
import useTheme from "@/hooks/useTheme";
import useThemedStyles from "@/hooks/useThemedStyles";
import analysisService from "@/services/analysisService";
import categoryService from "@/services/categoryService";
import sectorService from "@/services/sectorService";
import type Sector from "@/types/Sector";
import type SectorsScreenProps from "@/types/SectorsScreenProps";
import createThemedStyles from "@/utils/createThemedStyles";
import getErrorMessage from "@/utils/error";
import moneyUtils from "@/utils/money";

const { DEFAULT_CURRENCY_CODE } = appConstants;
const { deleteSector, getSectorCategoryOwners, getSectors } = sectorService;
const { getSectorSpend } = analysisService;
const { getCategories } = categoryService;
const { compareMoney, formatMoney, ZERO_AMOUNT } = moneyUtils;

const SectorsScreen = ({
	navigation,
}: SectorsScreenProps): React.JSX.Element => {
	const { colors: COLORS } = useTheme();
	const styles = useThemedStyles(themedStyles);
	const { database, refreshData } = useDatabaseContext();
	const dialog = useAppDialog();
	const [sectors, setSectors] = useState<readonly Sector[]>([]);
	const [error, setError] = useState("");
	const [searchVisible, setSearchVisible] = useState(false);
	const [searchQuery, setSearchQuery] = useState("");
	const [searchDebounced, setSearchDebounced] = useState("");
	const [sectorSpend, setSectorSpend] = useState<ReadonlyMap<string, string>>(
		new Map(),
	);
	const [unmapped, setUnmapped] = useState({ total: 0, unmapped: 0 });

	const getScreenData = useCallback(async (): Promise<void> => {
		try {
			setError("");
			const [sectorRows, spend, owners, categoryRows] = await Promise.all(
				[
					getSectors(database),
					getSectorSpend(database),
					getSectorCategoryOwners(database),
					getCategories(database),
				],
			);
			setSectors(sectorRows);
			setSectorSpend(spend);
			setUnmapped({
				total: categoryRows.length,
				unmapped: categoryRows.filter(
					(category) => !owners.has(category.id),
				).length,
			});
		} catch (caughtError: unknown) {
			setError(getErrorMessage(caughtError));
		}
	}, [database]);

	useFocusEffect(
		useCallback(() => {
			void getScreenData();
		}, [getScreenData]),
	);

	useEffect(() => {
		const timer = setTimeout(() => setSearchDebounced(searchQuery), 250);
		return () => clearTimeout(timer);
	}, [searchQuery]);

	useLayoutEffect(() => {
		navigation.setOptions({
			headerRight: () => (
				<HeaderMenu
					items={[
						{
							icon: searchVisible
								? "close-outline"
								: "search-outline",
							isActive: searchVisible,
							label: searchVisible
								? MESSAGES.COMMON.CLOSE_SEARCH
								: MESSAGES.COMMON.SEARCH,
							onPress: () => {
								setSearchVisible((visible) => !visible);
								setSearchQuery("");
								setSearchDebounced("");
							},
						},
					]}
				/>
			),
		});
	}, [navigation, searchVisible]);

	const handleDelete = useCallback(
		(id: string, name: string): void => {
			dialog.confirm({
				title: `Delete "${name}"?`,
				message:
					"The sector and its category grouping will be removed. Categories stay untouched.",
				confirmLabel: MESSAGES.COMMON.DELETE,
				variant: "danger",
				onConfirm: () => {
					void (async () => {
						try {
							await deleteSector(database, id);
							refreshData();
							await getScreenData();
						} catch (caughtError: unknown) {
							dialog.showMessage({
								title: MESSAGES.COMMON.UNABLE_TO_DELETE,
								message: getErrorMessage(caughtError),
								variant: "danger",
							});
						}
					})();
				},
			});
		},
		[database, dialog, getScreenData, refreshData],
	);

	const filteredSectors = useMemo(() => {
		const base = !searchDebounced.trim()
			? sectors
			: sectors.filter((sector) =>
					sector.name
						.toLowerCase()
						.includes(searchDebounced.trim().toLowerCase()),
				);
		return [...base].sort((left, right) =>
			compareMoney(
				sectorSpend.get(left.id) ?? ZERO_AMOUNT,
				sectorSpend.get(right.id) ?? ZERO_AMOUNT,
			),
		);
	}, [sectors, sectorSpend, searchDebounced]);

	const spendColor = useCallback(
		(amount: string): string =>
			compareMoney(amount, ZERO_AMOUNT) < 0
				? COLORS.danger
				: compareMoney(amount, ZERO_AMOUNT) > 0
					? COLORS.success
					: COLORS.warning,
		[COLORS],
	);

	const renderSectorItem = useCallback(
		({ item: sector }: ListItemProps<Sector>): React.JSX.Element => (
			<Pressable
				onPress={() =>
					navigation.navigate("SectorForm", {
						entityId: sector.id,
					})
				}
			>
				<GlassCard>
					<View style={styles.row}>
						<View style={styles.iconBox}>
							<Ionicons
								color={COLORS.lavender}
								name="grid-outline"
								size={22}
							/>
						</View>
						<View style={styles.details}>
							<CustomText style={styles.title}>
								{sector.name}
							</CustomText>
							<CustomText style={styles.meta}>
								{sector.categoryCount}{" "}
								{sector.categoryCount === 1
									? "category"
									: "categories"}{" "}
								•{" "}
								<CustomText
									style={[
										styles.meta,
										styles.spendValue,
										{
											color: spendColor(
												sectorSpend.get(sector.id) ??
													ZERO_AMOUNT,
											),
										},
									]}
								>
									{formatMoney(
										sectorSpend.get(sector.id) ??
											ZERO_AMOUNT,
										DEFAULT_CURRENCY_CODE,
									)}
								</CustomText>
							</CustomText>
						</View>
						<Pressable
							accessibilityLabel={MESSAGES.COMMON.DELETE}
							accessibilityRole="button"
							hitSlop={8}
							onPress={() => handleDelete(sector.id, sector.name)}
							style={({ pressed }) => [
								styles.actionIcon,
								pressed && styles.actionIconPressed,
							]}
						>
							<Ionicons
								color={COLORS.textMuted}
								name="trash-outline"
								size={17}
							/>
						</Pressable>
					</View>
				</GlassCard>
			</Pressable>
		),
		[handleDelete, navigation, spendColor, styles, COLORS, sectorSpend],
	);

	const listHeader = useMemo(
		() => (
			<ListHeader>
				{searchVisible ? (
					<SearchBar
						onChangeText={setSearchQuery}
						placeholder={MESSAGES.SECTORS.SEARCH_PLACEHOLDER}
						value={searchQuery}
					/>
				) : null}
				{unmapped.unmapped ? (
					<Notice
						message={`${unmapped.unmapped} out of ${unmapped.total} categories are not yet mapped to a sector.`}
						tone="warning"
					/>
				) : null}
				{error ? <Notice message={error} tone="danger" /> : null}
			</ListHeader>
		),
		[error, searchQuery, searchVisible, unmapped],
	);

	const listEmpty = useMemo(() => {
		const isFiltered = !!searchDebounced.trim();
		return (
			<EmptyState
				icon={isFiltered ? "search-outline" : "grid-outline"}
				message={
					isFiltered
						? MESSAGES.COMMON.NO_SEARCH_RESULTS
						: MESSAGES.SECTORS.EMPTY_MESSAGE
				}
				title={
					isFiltered
						? MESSAGES.SECTORS.NO_MATCHES_TITLE
						: MESSAGES.SECTORS.EMPTY_TITLE
				}
			/>
		);
	}, [searchDebounced]);

	return (
		<View style={styles.screen}>
			<ScreenList
				ListEmptyComponent={listEmpty}
				ListHeaderComponent={listHeader}
				data={filteredSectors}
				keyExtractor={(sector) => sector.id}
				renderItem={renderSectorItem}
			/>
			<FloatingAddButton
				onPress={() => navigation.navigate("SectorForm")}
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
		row: {
			flexDirection: FLEX.ROW,
			alignItems: ALIGN.CENTER,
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
		spendValue: {
			fontWeight: FONT_WEIGHT.BOLD,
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
		actionIconPressed: {
			transform: [{ scale: SCALE.STRONG }],
		},
	}),
);

export default SectorsScreen;
