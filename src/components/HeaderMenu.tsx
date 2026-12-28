import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useRef } from "react";
import { BackHandler, Pressable, StyleSheet, View } from "react-native";

import CustomText from "@/components/CustomText";
import HeaderIconButton from "@/components/HeaderIconButton";
import MESSAGES from "@/constants/messageConstants";
import styleConstants from "@/constants/styleConstants";
import useModalSheet from "@/hooks/useModalSheet";
import useTheme from "@/hooks/useTheme";
import useThemedStyles from "@/hooks/useThemedStyles";
import type HeaderMenuProps from "@/types/HeaderMenuProps";
import type HeaderMenuSheetProps from "@/types/HeaderMenuSheetProps";
import createThemedStyles from "@/utils/createThemedStyles";

const HeaderMenuSheet = ({
	items,
	onClose,
}: HeaderMenuSheetProps): React.JSX.Element => {
	const { colors: COLORS } = useTheme();
	const styles = useThemedStyles(themedStyles);

	useEffect(() => {
		const subscription = BackHandler.addEventListener(
			"hardwareBackPress",
			() => {
				onClose();
				return true;
			},
		);
		return () => subscription.remove();
	}, [onClose]);

	return (
		<Pressable onPress={onClose} style={styles.overlay}>
			<View style={styles.menu}>
				{items.map((item) => (
					<Pressable
						accessibilityLabel={item.label}
						accessibilityRole="menuitem"
						accessibilityState={{
							disabled: item.isDisabled ?? false,
						}}
						disabled={item.isDisabled}
						key={item.label}
						onPress={() => {
							onClose();
							item.onPress();
						}}
						style={({ pressed }) => [
							styles.item,
							pressed && !item.isDisabled && styles.itemPressed,
							item.isDisabled ? styles.disabled : null,
						]}
					>
						<Ionicons
							color={
								item.isDanger ? COLORS.danger : COLORS.textMuted
							}
							name={item.icon}
							size={18}
						/>
						<CustomText
							style={[
								styles.itemText,
								item.isDanger ? styles.dangerText : null,
							]}
						>
							{item.label}
						</CustomText>
						{item.isActive ? (
							<Ionicons
								color={COLORS.primaryBright}
								name="checkmark"
								size={18}
							/>
						) : null}
					</Pressable>
				))}
			</View>
		</Pressable>
	);
};

const HeaderMenu = ({ items }: HeaderMenuProps): React.JSX.Element => {
	const sheetHost = useModalSheet();
	const sheetIdRef = useRef(0);

	useEffect(
		() => () => {
			sheetHost.hide(sheetIdRef.current);
		},
		[sheetHost],
	);

	const handleOpen = (): void => {
		let sheetId = 0;
		const closeSheet = (): void => sheetHost.hide(sheetId);
		sheetId = sheetHost.show(
			<HeaderMenuSheet items={items} onClose={closeSheet} />,
		);
		sheetIdRef.current = sheetId;
	};

	return (
		<HeaderIconButton
			accessibilityLabel={MESSAGES.COMMON.MENU}
			icon="ellipsis-vertical"
			onPress={handleOpen}
		/>
	);
};

const {
	ALIGN,
	BORDER,
	FLEX,
	FONT_SIZE,
	FONT_WEIGHT,
	OPACITY,
	RADIUS,
	SIZES,
	SPACING,
} = styleConstants;

const themedStyles = createThemedStyles((COLORS) =>
	StyleSheet.create({
		overlay: {
			flex: FLEX.FILL,
			backgroundColor: COLORS.overlayStrong,
		},
		menu: {
			position: "absolute",
			top: SPACING.S56,
			right: SPACING.S16,
			minWidth: SIZES.S240,
			borderRadius: RADIUS.S16,
			backgroundColor: COLORS.glassStrong,
			borderWidth: BORDER.THIN,
			borderColor: COLORS.borderStrong,
			paddingVertical: SPACING.S8,
		},
		item: {
			minHeight: SIZES.S44,
			paddingHorizontal: SPACING.S14,
			flexDirection: FLEX.ROW,
			alignItems: ALIGN.CENTER,
			gap: SPACING.S12,
		},
		itemPressed: {
			backgroundColor: COLORS.primaryMuted,
		},
		disabled: {
			opacity: OPACITY.MEDIUM,
		},
		itemText: {
			flex: FLEX.FILL,
			color: COLORS.text,
			fontSize: FONT_SIZE.S15,
			fontWeight: FONT_WEIGHT.BOLD,
		},
		dangerText: {
			color: COLORS.danger,
		},
	}),
);

export default HeaderMenu;
