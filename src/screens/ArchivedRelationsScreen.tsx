import CustomText from "@/components/CustomText";
import type ListItemProps from "@/types/ListItemProps";

import Ionicons from "@expo/vector-icons/Ionicons";
import { useFocusEffect } from "@react-navigation/native";
import {
	type ComponentProps,
	useCallback,
	useEffect,
	useLayoutEffect,
	useMemo,
	useState,
} from "react";
import { Pressable, StyleSheet, View } from "react-native";

import EmptyState from "@/components/EmptyState";
import GlassCard from "@/components/GlassCard";
import HeaderMenu from "@/components/HeaderMenu";
import ListHeader from "@/components/ListHeader";
import Notice from "@/components/Notice";
import ScreenList from "@/components/ScreenList";
import SearchBar from "@/components/SearchBar";
import MESSAGES from "@/constants/messageConstants";
import styleConstants from "@/constants/styleConstants";
import useAppDialog from "@/hooks/useAppDialog";
import useDatabaseContext from "@/hooks/useDatabaseContext";
import useTheme from "@/hooks/useTheme";
import useThemedStyles from "@/hooks/useThemedStyles";
import categoryService from "@/services/categoryService";
import investmentService from "@/services/investmentService";
import sourceService from "@/services/sourceService";
import tripService from "@/services/tripService";
import type ArchivedEntity from "@/types/ArchivedEntity";
import type ArchivedListRow from "@/types/ArchivedListRow";
import type ArchivedRelationsScreenProps from "@/types/ArchivedRelationsScreenProps";
import type Category from "@/types/Category";
import type Investment from "@/types/Investment";
import type RelationKind from "@/types/RelationKind";
import type Source from "@/types/Source";
import type Trip from "@/types/Trip";
import createThemedStyles from "@/utils/createThemedStyles";
import getErrorMessage from "@/utils/error";
import getRelationLabels from "@/utils/relation";
const { getArchivedCategories, setCategoryArchived } = categoryService;
const { getArchivedInvestments, setInvestmentArchived } = investmentService;
const { getArchivedSources, setSourceArchived } = sourceService;
const { getArchivedTrips, setTripArchived } = tripService;

const KIND_ICON: Record<RelationKind, ComponentProps<typeof Ionicons>["name"]> =
	{
		SOURCE: "wallet-outline",
		CATEGORY: "pricetag-outline",
		TRIP: "airplane-outline",
		INVESTMENT: "trending-up",
	};

const ArchivedRelationsScreen = ({
	navigation,
}: ArchivedRelationsScreenProps): React.JSX.Element => {
	const { colors: COLORS } = useTheme();
	const styles = useThemedStyles(themedStyles);
	const { database, refreshData } = useDatabaseContext();
	const dialog = useAppDialog();
	const [sources, setSources] = useState<readonly Source[]>([]);
	const [categories, setCategories] = useState<readonly Category[]>([]);
	const [trips, setTrips] = useState<readonly Trip[]>([]);
	const [investments, setInvestments] = useState<readonly Investment[]>([]);
	const [error, setError] = useState("");
	const [searchVisible, setSearchVisible] = useState(false);
	const [searchQuery, setSearchQuery] = useState("");
	const [searchDebounced, setSearchDebounced] = useState("");

	const getScreenData = useCallback(async (): Promise<void> => {
		try {
			setError("");
			const [
				loadedSources,
				loadedCategories,
				loadedTrips,
				loadedInvestments,
			] = await Promise.all([
				getArchivedSources(database),
				getArchivedCategories(database),
				getArchivedTrips(database),
				getArchivedInvestments(database),
			]);
			setSources(loadedSources);
			setCategories(loadedCategories);
			setTrips(loadedTrips);
			setInvestments(loadedInvestments);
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

	const handleRestore = useCallback(
		async (kind: RelationKind, id: string): Promise<void> => {
			try {
				if (kind === "SOURCE") {
					await setSourceArchived(database, id, false);
				} else if (kind === "CATEGORY") {
					await setCategoryArchived(database, id, false);
				} else if (kind === "TRIP") {
					await setTripArchived(database, id, false);
				} else {
					await setInvestmentArchived(database, id, false);
				}
				refreshData();
				// Restored entities are excluded at the query level here, so
				// reloading immediately removes it from this screen without
				// needing to navigate away and back
				await getScreenData();
			} catch (caughtError: unknown) {
				dialog.showMessage({
					title: MESSAGES.ARCHIVED.UNABLE_TO_RESTORE,
					message: getErrorMessage(caughtError),
					variant: "danger",
				});
			}
		},
		[database, dialog, getScreenData, refreshData],
	);

	const handleRestorePress = useCallback(
		(kind: RelationKind, id: string, name: string): void => {
			dialog.confirm({
				title: `Restore "${name}"?`,
				message: MESSAGES.ARCHIVED.RESTORE_CONFIRM,
				confirmLabel: MESSAGES.COMMON.RESTORE,
				variant: "success",
				onConfirm: () => void handleRestore(kind, id),
			});
		},
		[dialog, handleRestore],
	);

	const listData = useMemo((): readonly ArchivedListRow[] => {
		const query = searchDebounced.trim().toLowerCase();
		const matches = (name: string): boolean =>
			!query || name.toLowerCase().includes(query);

		const rows: ArchivedListRow[] = [];

		const pushGroup = (
			kind: RelationKind,
			entities: readonly ArchivedEntity[],
		): void => {
			const filteredEntities = entities.filter((entity) =>
				matches(entity.name),
			);
			if (filteredEntities.length === 0) {
				return;
			}
			rows.push({
				type: "header",
				key: `header-${kind}`,
				label: getRelationLabels(kind).title,
			});
			for (const entity of filteredEntities) {
				rows.push({
					type: "entity",
					key: `${kind}-${entity.id}`,
					kind,
					entity,
				});
			}
		};

		pushGroup("SOURCE", sources);
		pushGroup("CATEGORY", categories);
		pushGroup("TRIP", trips);
		pushGroup("INVESTMENT", investments);

		return rows;
	}, [categories, investments, searchDebounced, sources, trips]);

	const renderArchivedItem = useCallback(
		({ item }: ListItemProps<ArchivedListRow>): React.JSX.Element => {
			if (item.type === "header") {
				return (
					<CustomText style={styles.sectionHeading}>
						{item.label}
					</CustomText>
				);
			}
			return (
				<Pressable
					onPress={() =>
						handleRestorePress(
							item.kind,
							item.entity.id,
							item.entity.name,
						)
					}
				>
					<GlassCard>
						<View style={styles.row}>
							<View style={styles.iconBox}>
								<Ionicons
									color={COLORS.textMuted}
									name={KIND_ICON[item.kind]}
									size={20}
								/>
							</View>
							<View style={styles.details}>
								<CustomText style={styles.title}>
									{item.entity.name}
								</CustomText>
								<CustomText style={styles.meta}>
									Tap to restore
								</CustomText>
							</View>
							<Ionicons
								color={COLORS.textDim}
								name="refresh-outline"
								size={18}
							/>
						</View>
					</GlassCard>
				</Pressable>
			);
		},
		[handleRestorePress, styles, COLORS],
	);

	const listHeader = useMemo(
		() => (
			<ListHeader>
				{searchVisible ? (
					<SearchBar
						onChangeText={setSearchQuery}
						placeholder={MESSAGES.ARCHIVED.SEARCH_PLACEHOLDER}
						value={searchQuery}
					/>
				) : null}
				{error ? <Notice message={error} tone="danger" /> : null}
			</ListHeader>
		),
		[error, searchQuery, searchVisible],
	);

	const listEmpty = useMemo(
		() => (
			<EmptyState
				icon="archive-outline"
				message={
					searchDebounced.trim()
						? MESSAGES.ARCHIVED.NO_MATCHES_MESSAGE
						: MESSAGES.ARCHIVED.EMPTY_MESSAGE
				}
				title={MESSAGES.ARCHIVED.EMPTY_TITLE}
			/>
		),
		[searchDebounced],
	);

	return (
		<View style={styles.screen}>
			<ScreenList
				ListEmptyComponent={listEmpty}
				ListHeaderComponent={listHeader}
				data={listData}
				keyExtractor={(row) => row.key}
				renderItem={renderArchivedItem}
			/>
		</View>
	);
};

const {
	ALIGN,
	FLEX,
	FONT_SIZE,
	FONT_WEIGHT,
	LETTER_SPACING,
	RADIUS,
	SIZES,
	SPACING,
	TEXT_TRANSFORM,
} = styleConstants;

const themedStyles = createThemedStyles((COLORS) =>
	StyleSheet.create({
		screen: {
			flex: FLEX.FILL,
			backgroundColor: COLORS.background,
		},
		sectionHeading: {
			color: COLORS.textMuted,
			fontSize: FONT_SIZE.S12,
			fontWeight: FONT_WEIGHT.BLACK,
			letterSpacing: LETTER_SPACING.WIDE,
			textTransform: TEXT_TRANSFORM.UPPERCASE,
			marginBottom: SPACING.S6,
			marginTop: SPACING.S4,
		},
		row: {
			flexDirection: FLEX.ROW,
			alignItems: ALIGN.CENTER,
			gap: SPACING.S12,
		},
		iconBox: {
			width: SIZES.S40,
			height: SIZES.S40,
			borderRadius: RADIUS.S14,
			backgroundColor: COLORS.surfaceRaised,
			alignItems: ALIGN.CENTER,
			justifyContent: ALIGN.CENTER,
		},
		details: {
			flex: FLEX.FILL,
			gap: SPACING.S2,
		},
		title: {
			color: COLORS.text,
			fontSize: FONT_SIZE.S15,
			fontWeight: FONT_WEIGHT.BLACK,
		},
		meta: {
			color: COLORS.textMuted,
			fontSize: FONT_SIZE.S12,
		},
	}),
);

export default ArchivedRelationsScreen;
