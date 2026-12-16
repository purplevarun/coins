import type ThemeColors from "@/types/ThemeColors";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import styleConstants from "@/constants/styleConstants";
import useTheme from "@/hooks/useTheme";
import useThemedStyles from "@/hooks/useThemedStyles";
import type GlassCardProps from "@/types/GlassCardProps";
import createThemedStyles from "@/utils/createThemedStyles";

const { BORDER, FLEX, OVERFLOW, RADIUS, SPACING } = styleConstants;

const getAccentColor = (
	COLORS: ThemeColors,
	accent: GlassCardProps["accent"],
): string => {
	if (accent === "success") {
		return COLORS.success;
	}
	if (accent === "danger") {
		return COLORS.danger;
	}
	if (accent === "warning") {
		return COLORS.warning;
	}
	return COLORS.border;
};

const GlassCard = ({
	children,
	accent = "default",
	contentStyle,
	style,
}: GlassCardProps): ReactNode => {
	const { colors: COLORS } = useTheme();
	const styles = useThemedStyles(themedStyles);
	return (
		<View
			style={[
				styles.wrapper,
				{ borderColor: getAccentColor(COLORS, accent) },
				style,
			]}
		>
			<View style={[styles.content, contentStyle]}>{children}</View>
		</View>
	);
};

const themedStyles = createThemedStyles((COLORS) =>
	StyleSheet.create({
		wrapper: {
			overflow: OVERFLOW.HIDDEN,
			borderWidth: BORDER.THICK,
			borderBottomWidth: BORDER.LIP,
			borderRadius: RADIUS.S20,
			backgroundColor: COLORS.glass,
		},
		content: {
			flexGrow: FLEX.FILL,
			backgroundColor: COLORS.glass,
			padding: SPACING.S16,
		},
	}),
);

export default GlassCard;
