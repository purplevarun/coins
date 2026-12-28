import { StyleSheet, View } from "react-native";

import CustomText from "@/components/CustomText";
import HeaderMenu from "@/components/HeaderMenu";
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
			<HeaderMenu
				items={[
					{
						icon: "search-outline",
						label: MESSAGES.COMMON.SEARCH,
						onPress: onPressSearch,
					},
					{
						icon: "settings-outline",
						label: MESSAGES.HOME.SETTINGS,
						onPress: onPressSettings,
					},
				]}
			/>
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
	}),
);

export default Header;
