import { StyleSheet, View } from "react-native";

import CustomText from "@/components/CustomText";
import HeaderIconButton from "@/components/HeaderIconButton";
import MESSAGES from "@/constants/messageConstants";
import styleConstants from "@/constants/styleConstants";
import useThemedStyles from "@/hooks/useThemedStyles";
import type HeaderProps from "@/types/HeaderProps";
import createThemedStyles from "@/utils/createThemedStyles";

const {
	ALIGN,
	FLEX,
	FONT_SIZE,
	FONT_WEIGHT,
	LETTER_SPACING,
	RADIUS,
	SIZES,
	SPACING,
} = styleConstants;

const Header = ({
	unreadCount,
	onPressNotifications,
	onPressSearch,
	onPressSettings,
}: HeaderProps): React.JSX.Element => {
	const styles = useThemedStyles(themedStyles);
	return (
		<View style={styles.header}>
			<CustomText
				adjustsFontSizeToFit
				numberOfLines={1}
				style={styles.appName}
			>
				Purple
				<CustomText style={styles.appNameAccent}>coins</CustomText>
			</CustomText>
			<View style={styles.headerActions}>
				<HeaderIconButton
					accessibilityLabel={MESSAGES.COMMON.SEARCH}
					icon="search-outline"
					onPress={onPressSearch}
				/>
				<View>
					<HeaderIconButton
						accessibilityLabel={MESSAGES.NOTIFICATIONS.TITLE}
						icon="notifications-outline"
						onPress={onPressNotifications}
					/>
					{unreadCount > 0 ? (
						<View style={styles.badge}>
							<CustomText style={styles.badgeText}>
								{unreadCount}
							</CustomText>
						</View>
					) : null}
				</View>
				<HeaderIconButton
					accessibilityLabel={MESSAGES.HOME.SETTINGS}
					icon="settings-outline"
					onPress={onPressSettings}
				/>
			</View>
		</View>
	);
};

const themedStyles = createThemedStyles((COLORS) =>
	StyleSheet.create({
		header: {
			marginTop: SPACING.N6,
			marginBottom: SPACING.S8,
			flexDirection: FLEX.ROW,
			alignItems: ALIGN.CENTER,
			justifyContent: ALIGN.SPACE_BETWEEN,
			gap: SPACING.S12,
		},
		appName: {
			flex: FLEX.FILL,
			color: COLORS.text,
			fontSize: FONT_SIZE.S30,
			fontWeight: FONT_WEIGHT.BLACK,
			letterSpacing: LETTER_SPACING.NONE,
		},
		appNameAccent: {
			color: COLORS.primary,
		},
		headerActions: {
			flexDirection: FLEX.ROW,
			flexShrink: FLEX.NONE,
			gap: SPACING.S8,
		},
		badge: {
			position: "absolute",
			top: SPACING.N2,
			right: SPACING.N2,
			minWidth: SIZES.S16,
			height: SIZES.S16,
			borderRadius: RADIUS.PILL,
			backgroundColor: COLORS.danger,
			alignItems: ALIGN.CENTER,
			justifyContent: ALIGN.CENTER,
			paddingHorizontal: SPACING.S4,
		},
		badgeText: {
			color: COLORS.text,
			fontSize: FONT_SIZE.S10,
			fontWeight: FONT_WEIGHT.BOLD,
		},
	}),
);

export default Header;
