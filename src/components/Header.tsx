import { StyleSheet, View } from "react-native";

import CustomText from "@/components/CustomText";
import HeaderIconButton from "@/components/HeaderIconButton";
import MarqueeText from "@/components/MarqueeText";
import MESSAGES from "@/constants/messageConstants";
import styleConstants from "@/constants/styleConstants";
import useThemedStyles from "@/hooks/useThemedStyles";
import type HeaderProps from "@/types/HeaderProps";
import createThemedStyles from "@/utils/createThemedStyles";

const { ALIGN, FLEX, FONT_SIZE, FONT_WEIGHT, LETTER_SPACING, SPACING } =
	styleConstants;

const Header = ({
	onPressSearch,
	onPressSettings,
}: HeaderProps): React.JSX.Element => {
	const styles = useThemedStyles(themedStyles);
	return (
		<View style={styles.header}>
			<MarqueeText style={styles.appName}>
				Purple
				<CustomText style={styles.appNameAccent}>coins</CustomText>
			</MarqueeText>
			<View style={styles.headerActions}>
				<HeaderIconButton
					accessibilityLabel={MESSAGES.COMMON.SEARCH}
					icon="search-outline"
					onPress={onPressSearch}
				/>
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
	}),
);

export default Header;
