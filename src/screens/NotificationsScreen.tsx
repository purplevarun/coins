import Ionicons from "@expo/vector-icons/Ionicons";

import {
	useCallback,
	useEffect,
	useLayoutEffect,
	useMemo,
	useState,
} from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Swipeable } from "react-native-gesture-handler";

import CustomText from "@/components/CustomText";
import EmptyState from "@/components/EmptyState";
import GlassCard from "@/components/GlassCard";
import HeaderIconButton from "@/components/HeaderIconButton";
import ListHeader from "@/components/ListHeader";
import Notice from "@/components/Notice";
import ScreenList from "@/components/ScreenList";
import MESSAGES from "@/constants/messageConstants";
import styleConstants from "@/constants/styleConstants";
import useAppDialog from "@/hooks/useAppDialog";
import useDatabaseContext from "@/hooks/useDatabaseContext";
import useTheme from "@/hooks/useTheme";
import useThemedStyles from "@/hooks/useThemedStyles";
import notificationService from "@/services/notificationService";
import type IconName from "@/types/IconName";
import type ListItemProps from "@/types/ListItemProps";
import type NotificationKind from "@/types/NotificationKind";
import type NotificationRow from "@/types/NotificationRow";
import type NotificationsScreenProps from "@/types/NotificationsScreenProps";
import type ThemeColors from "@/types/ThemeColors";
import createThemedStyles from "@/utils/createThemedStyles";
import dateUtils from "@/utils/date";
import getErrorMessage from "@/utils/error";
import runAfterRender from "@/utils/runAfterRender";

const { clearAllNotifications, clearNotification, getNotifications, markRead } =
	notificationService;
const { formatDateTime } = dateUtils;

const KIND_ICON: Readonly<Record<NotificationKind, IconName>> = {
	anomaly: "alert-circle-outline",
	backup: "cloud-upload-outline",
	budget: "wallet-outline",
	insight: "bulb-outline",
};

const KIND_COLOR: Readonly<Record<NotificationKind, keyof ThemeColors>> = {
	anomaly: "warning",
	backup: "blue",
	budget: "warning",
	insight: "primaryBright",
};

const NotificationsScreen = ({
	navigation,
}: NotificationsScreenProps): React.JSX.Element => {
	const { colors: COLORS } = useTheme();
	const styles = useThemedStyles(themedStyles);
	const { database, dataVersion, refreshData } = useDatabaseContext();
	const dialog = useAppDialog();
	const [notifications, setNotifications] = useState<
		readonly NotificationRow[]
	>([]);
	const [error, setError] = useState("");

	const getScreenData = useCallback(async (): Promise<void> => {
		try {
			setNotifications(await getNotifications(database));
			setError("");
		} catch (caughtError: unknown) {
			setError(getErrorMessage(caughtError));
		}
	}, [database]);

	useEffect(
		() =>
			runAfterRender(() => {
				void getScreenData();
			}),
		[dataVersion, getScreenData],
	);

	const hasNotifications = notifications.length > 0;

	const onPressNotification = useCallback(
		async (id: string): Promise<void> => {
			try {
				await markRead(database, id);
				await getScreenData();
				refreshData();
			} catch (caughtError: unknown) {
				setError(getErrorMessage(caughtError));
			}
		},
		[database, getScreenData, refreshData],
	);

	const onClearNotification = useCallback(
		async (id: string): Promise<void> => {
			try {
				await clearNotification(database, id);
				await getScreenData();
				refreshData();
			} catch (caughtError: unknown) {
				setError(getErrorMessage(caughtError));
			}
		},
		[database, getScreenData, refreshData],
	);

	const onPressClearAll = useCallback((): void => {
		dialog.confirm({
			title: MESSAGES.NOTIFICATIONS.CLEAR_ALL_TITLE,
			message: MESSAGES.NOTIFICATIONS.CLEAR_ALL_MESSAGE,
			confirmLabel: MESSAGES.NOTIFICATIONS.CLEAR_ALL,
			variant: "danger",
			onConfirm: () => {
				const processClear = async (): Promise<void> => {
					try {
						await clearAllNotifications(database);
						await getScreenData();
						refreshData();
					} catch (caughtError: unknown) {
						setError(getErrorMessage(caughtError));
					}
				};
				void processClear();
			},
		});
	}, [database, dialog, getScreenData, refreshData]);

	useLayoutEffect(() => {
		navigation.setOptions({
			headerRight: () => (
				<HeaderIconButton
					accessibilityLabel={MESSAGES.NOTIFICATIONS.CLEAR_ALL}
					icon="checkmark-done-outline"
					isDisabled={!hasNotifications}
					onPress={onPressClearAll}
				/>
			),
		});
	}, [navigation, hasNotifications, onPressClearAll]);

	const renderNotification = useCallback(
		({ item }: ListItemProps<NotificationRow>): React.JSX.Element => {
			const unread = item.read_at === null;
			return (
				<Swipeable
					renderLeftActions={() => (
						<View style={styles.swipeAction}>
							<Ionicons
								color={COLORS.text}
								name="trash-outline"
								size={22}
							/>
						</View>
					)}
					onSwipeableOpen={(direction) => {
						if (direction === "left")
							void onClearNotification(item.id);
					}}
				>
					<Pressable
						accessibilityRole="button"
						onPress={() => {
							void onPressNotification(item.id);
						}}
					>
						<GlassCard>
							<View style={styles.row}>
								<View style={styles.iconBox}>
									<Ionicons
										color={COLORS[KIND_COLOR[item.kind]]}
										name={KIND_ICON[item.kind]}
										size={22}
									/>
								</View>
								<View style={styles.details}>
									<CustomText
										style={[
											styles.title,
											!unread && styles.read,
										]}
									>
										{item.title}
									</CustomText>
									<CustomText
										style={[
											styles.body,
											!unread && styles.read,
										]}
									>
										{item.body}
									</CustomText>
									<CustomText style={styles.meta}>
										{formatDateTime(item.created_at)}
									</CustomText>
								</View>
								{unread ? (
									<View style={styles.unreadDot} />
								) : null}
							</View>
						</GlassCard>
					</Pressable>
				</Swipeable>
			);
		},
		[COLORS, onClearNotification, onPressNotification, styles],
	);

	const listHeader = useMemo(
		() => (
			<ListHeader>
				{error ? <Notice message={error} tone="danger" /> : null}
			</ListHeader>
		),
		[error],
	);

	const listEmpty = useMemo(
		() => (
			<EmptyState
				icon="notifications-outline"
				message={MESSAGES.NOTIFICATIONS.EMPTY_MESSAGE}
				title={MESSAGES.NOTIFICATIONS.EMPTY_TITLE}
			/>
		),
		[],
	);

	return (
		<View style={styles.screen}>
			<ScreenList
				data={notifications}
				keyExtractor={(item) => item.id}
				ListEmptyComponent={listEmpty}
				ListHeaderComponent={listHeader}
				renderItem={renderNotification}
			/>
		</View>
	);
};

const { ALIGN, FLEX, FONT_SIZE, FONT_WEIGHT, RADIUS, SIZES, SPACING } =
	styleConstants;

const themedStyles = createThemedStyles((COLORS) =>
	StyleSheet.create({
		screen: {
			flex: FLEX.FILL,
			backgroundColor: COLORS.background,
		},
		row: {
			alignItems: ALIGN.START,
			flexDirection: FLEX.ROW,
			gap: SPACING.S10,
		},
		iconBox: {
			alignItems: ALIGN.CENTER,
			backgroundColor: COLORS.surfaceBright,
			borderRadius: RADIUS.S5,
			height: SIZES.S40,
			justifyContent: ALIGN.CENTER,
			width: SIZES.S40,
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
		body: {
			color: COLORS.textMuted,
			fontSize: FONT_SIZE.S14,
		},
		read: {
			opacity: 0.55,
		},
		meta: {
			color: COLORS.textMuted,
			fontSize: FONT_SIZE.S11,
		},
		unreadDot: {
			backgroundColor: COLORS.primary,
			borderRadius: RADIUS.S4,
			height: SIZES.S8,
			width: SIZES.S8,
		},
		swipeAction: {
			alignItems: ALIGN.CENTER,
			backgroundColor: COLORS.danger,
			borderRadius: RADIUS.S14,
			justifyContent: ALIGN.CENTER,
			width: SIZES.S64,
		},
	}),
);

export default NotificationsScreen;
