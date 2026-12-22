import Ionicons from "@expo/vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";
import { useMemo, useRef } from "react";
import { Animated, Image, Pressable, StyleSheet, View } from "react-native";

import CustomText from "@/components/CustomText";
import MarqueeText from "@/components/MarqueeText";
import MESSAGES from "@/constants/messageConstants";
import styleConstants from "@/constants/styleConstants";
import type CardBackRowProps from "@/types/CardBackRowProps";
import type NetworkMarkProps from "@/types/NetworkMarkProps";
import type PaymentCardProps from "@/types/PaymentCardProps";
import detectCardNetwork from "@/utils/cardNetwork";
import centurionArt from "../../assets/centurion.png";
const {
	ALIGN,
	BORDER,
	FLEX,
	FONT_SIZE,
	FONT_VARIANT,
	FONT_WEIGHT,
	LETTER_SPACING,
	POSITION,
	RADIUS,
	SPACING,
	TEXT_TRANSFORM,
} = styleConstants;

const FLIP_DURATION_MS = 420;
const CARD_ASPECT_RATIO = 1.586;

const formatCardGroups = (cardNumber: string, isRevealed: boolean): string => {
	const groups = cardNumber.replace(/\s+/g, "").match(/.{1,4}/g) ?? [];
	return groups
		.map((group, index) =>
			!isRevealed && index < groups.length - 1
				? "•".repeat(group.length)
				: group,
		)
		.join("  ");
};

const NetworkMark = ({
	mark,
	label,
	accent,
}: NetworkMarkProps): React.JSX.Element => (
	<View style={styles.mark}>
		{mark?.kind === "circles" ? (
			<View style={styles.circlesRow}>
				<View
					style={[styles.circle, { backgroundColor: mark.colors[0] }]}
				/>
				<View
					style={[
						styles.circle,
						styles.circleOverlap,
						{ backgroundColor: mark.colors[1] },
					]}
				/>
			</View>
		) : null}
		{mark?.kind === "stripes" ? (
			<View style={styles.circlesRow}>
				{mark.colors.map((color) => (
					<View
						key={color}
						style={[styles.stripeBar, { backgroundColor: color }]}
					/>
				))}
			</View>
		) : null}
		{mark?.kind === "disc" ? (
			<View style={[styles.disc, { backgroundColor: mark.color }]} />
		) : null}
		{mark?.kind === "badge" ? (
			<View style={styles.badge}>
				<CustomText
					numberOfLines={1}
					style={[styles.markText, { color: accent }]}
				>
					{label}
				</CustomText>
			</View>
		) : null}
		{mark?.kind === "visa" ? (
			<View style={styles.visaBox}>
				<View style={styles.visaFlag} />
				<CustomText numberOfLines={1} style={styles.visaText}>
					{label}
				</CustomText>
			</View>
		) : null}
		{mark?.kind === "amex" ? (
			<View style={styles.amexBox}>
				<CustomText numberOfLines={1} style={styles.amexText}>
					AMERICAN
				</CustomText>
				<CustomText numberOfLines={1} style={styles.amexText}>
					EXPRESS
				</CustomText>
			</View>
		) : null}
		{mark?.kind === "rupay" ? (
			<View style={styles.rupayMark}>
				<View style={styles.rupayTriGreen} />
				<View style={styles.rupayTriOrange} />
			</View>
		) : null}
		{mark?.kind === "diners" ? (
			<View style={styles.dinersRing}>
				<CustomText style={styles.dinersText}>DC</CustomText>
			</View>
		) : null}
		{mark?.kind !== "badge" &&
		mark?.kind !== "amex" &&
		mark?.kind !== "visa" &&
		label ? (
			<CustomText
				numberOfLines={1}
				style={[
					styles.markText,
					{ color: accent },
					mark?.kind === "diners" ? styles.italicMarkText : null,
				]}
			>
				{label}
			</CustomText>
		) : null}
	</View>
);

const CopyFieldButton = ({
	label,
	onCopy,
	value,
}: CardBackRowProps): React.JSX.Element | null =>
	onCopy ? (
		<Pressable
			accessibilityLabel={`${MESSAGES.COMMON.COPY} ${label}`}
			accessibilityRole="button"
			onPress={() => onCopy(value, label)}
			style={styles.copyBtn}
		>
			<Ionicons color="#CFCFCF" name="copy-outline" size={14} />
		</Pressable>
	) : null;

const BackRow = ({
	label,
	value,
	onCopy,
}: CardBackRowProps): React.JSX.Element | null => {
	if (!value) return null;
	return (
		<View style={styles.backRow}>
			<View style={styles.backRowText}>
				<CustomText style={styles.backLabel}>{label}</CustomText>
				<CustomText numberOfLines={1} style={styles.backValue}>
					{value}
				</CustomText>
			</View>
			<CopyFieldButton label={label} onCopy={onCopy} value={value} />
		</View>
	);
};

const PaymentCard = ({
	card,
	isRevealed = false,
	onCopy,
}: PaymentCardProps): React.JSX.Element => {
	const network = detectCardNetwork(card);
	const flipRef = useRef<Animated.Value | null>(null);
	const flip = useMemo(() => (flipRef.current ??= new Animated.Value(0)), []);
	const isFlipped = useRef(false);
	const frontRotate = flip.interpolate({
		inputRange: [0, 1],
		outputRange: ["0deg", "180deg"],
	});
	const backRotate = flip.interpolate({
		inputRange: [0, 1],
		outputRange: ["180deg", "360deg"],
	});

	const handleFlip = (): void => {
		isFlipped.current = !isFlipped.current;
		Animated.timing(flip, {
			toValue: isFlipped.current ? 1 : 0,
			duration: FLIP_DURATION_MS,
			useNativeDriver: true,
		}).start();
	};

	const isIdentity = card.cardType === "IDENTITY_CARD";
	const isLight = !!network.light;
	const maskedNumber = formatCardGroups(card.cardNumber, isRevealed);
	const fullNumber = formatCardGroups(card.cardNumber, true);
	const backColors: readonly [string, string] = network.light
		? ["#1E1E26", "#0A0A0D"]
		: [network.colors[1], "#0A0A0D"];
	const chipEl = (
		<View style={styles.chip}>
			<View style={styles.chipLine} />
			<View style={styles.chipFork} />
		</View>
	);

	return (
		<Pressable
			accessibilityLabel={`${card.name} ${MESSAGES.VAULT.SHOW_CARD_DETAILS}`}
			accessibilityRole="button"
			onPress={handleFlip}
			style={styles.card}
		>
			<Animated.View
				style={[styles.face, { transform: [{ rotateY: frontRotate }] }]}
			>
				<LinearGradient
					colors={[...network.colors]}
					end={{ x: 1, y: 1 }}
					start={{ x: 0, y: 0 }}
					style={styles.facePadding}
				>
					{network.topStripe ? (
						<View style={styles.edgeStripeTop}>
							{network.topStripe.map((color) => (
								<View
									key={color}
									style={[
										styles.docStripeSeg,
										{ backgroundColor: color },
									]}
								/>
							))}
						</View>
					) : null}
					<View style={styles.topRow}>
						{network.header ? (
							<CustomText
								numberOfLines={1}
								style={[
									network.headerRight
										? styles.headerTextSide
										: styles.headerText,
									network.headerCenter
										? styles.headerTextCenter
										: null,
									{
										color:
											network.headerColor ??
											network.accent,
									},
								]}
							>
								{network.header}
							</CustomText>
						) : !isIdentity ? (
							chipEl
						) : (
							<View />
						)}
						{network.headerRight ? (
							<View style={styles.holder} />
						) : null}
						{!network.headerCenter ? (
							<NetworkMark
								accent={network.accent}
								label={
									network.header
										? (network.headerLabel ?? network.label)
										: network.label
								}
								mark={network.mark}
							/>
						) : null}
						{network.headerRight ? (
							<>
								<View style={styles.holder} />
								<CustomText
									numberOfLines={1}
									style={[
										styles.headerTextSide,
										{
											color:
												network.headerColor ??
												network.accent,
										},
									]}
								>
									{network.headerRight}
								</CustomText>
							</>
						) : null}
					</View>
					{network.centerEmblem ? (
						<View style={styles.emblemRow}>
							{chipEl}
							<View style={styles.emblemCenter}>
								<View style={styles.medallion}>
									<View style={styles.medallionInner}>
										<Image
											resizeMode="cover"
											source={centurionArt}
											style={styles.medallionArt}
										/>
									</View>
								</View>
							</View>
							<View style={styles.emblemBalance} />
						</View>
					) : null}
					{network.subHeader ? (
						<CustomText
							numberOfLines={1}
							style={[
								styles.subHeaderText,
								{
									color:
										network.headerColor ?? network.accent,
								},
							]}
						>
							{network.subHeader}
						</CustomText>
					) : null}
					<CustomText
						adjustsFontSizeToFit
						minimumFontScale={0.5}
						numberOfLines={1}
						style={[
							isLight ? styles.numberLight : styles.number,
							network.numberCenter ? styles.numberCentered : null,
							network.numberRight ? styles.numberRight : null,
							network.numberColor
								? { color: network.numberColor }
								: null,
						]}
					>
						{maskedNumber || "••••  ••••  ••••  ••••"}
					</CustomText>
					<View style={styles.bottomRow}>
						<MarqueeText
							style={
								isLight
									? styles.fieldValueLight
									: styles.fieldValue
							}
						>
							{card.name || MESSAGES.VAULT.NO_USERNAME}
						</MarqueeText>
					</View>
					{network.footerText ? (
						<CustomText numberOfLines={1} style={styles.footerText}>
							{network.footerText}
						</CustomText>
					) : null}
					{network.frame ? <View style={styles.innerFrame} /> : null}
				</LinearGradient>
			</Animated.View>
			<Animated.View
				style={[
					styles.face,
					styles.backFace,
					{ transform: [{ rotateY: backRotate }] },
				]}
			>
				<LinearGradient
					colors={[...backColors]}
					end={{ x: 1, y: 1 }}
					start={{ x: 0, y: 0 }}
					style={[styles.facePadding, styles.backFacePadding]}
				>
					<View style={styles.magStripe} />
					{!isIdentity && card.cvv ? (
						<View style={styles.signRow}>
							<View style={styles.signStrip} />
							<View style={styles.cvvBox}>
								<CustomText style={styles.cvvText}>
									{card.cvv}
								</CustomText>
							</View>
							<CopyFieldButton
								label={MESSAGES.COMPONENTS.CVV}
								onCopy={onCopy}
								value={card.cvv}
							/>
						</View>
					) : null}
					<View style={styles.backRows}>
						<BackRow
							label={MESSAGES.VAULT.CARD_NUMBER}
							onCopy={onCopy}
							value={fullNumber}
						/>
						{!isIdentity ? (
							<View style={styles.backSplit}>
								<View style={styles.backSplitCol}>
									<BackRow
										label={MESSAGES.VAULT.EXPIRY}
										value={card.expiry}
									/>
								</View>
								<View style={styles.backSplitCol}>
									<BackRow
										label={MESSAGES.COMPONENTS.PIN}
										onCopy={onCopy}
										value={card.pin}
									/>
								</View>
							</View>
						) : null}
					</View>
					<View style={styles.backFooter}>
						<NetworkMark
							accent={network.accent}
							label={network.label}
							mark={network.mark}
						/>
					</View>
				</LinearGradient>
			</Animated.View>
		</Pressable>
	);
};

const styles = StyleSheet.create({
	backFace: {
		backgroundColor: "#0A0A0D",
	},
	backFacePadding: {
		justifyContent: ALIGN.START,
	},
	backFooter: {
		alignItems: ALIGN.CENTER,
		flexDirection: FLEX.ROW,
		justifyContent: ALIGN.END,
		marginTop: SPACING.S4,
	},
	backLabel: {
		color: "#8E8E93",
		fontSize: FONT_SIZE.S10,
		letterSpacing: LETTER_SPACING.WIDE,
		textTransform: TEXT_TRANSFORM.UPPERCASE,
	},
	backRow: {
		alignItems: ALIGN.CENTER,
		flexDirection: FLEX.ROW,
		gap: SPACING.S4,
	},
	backRowText: {
		flex: FLEX.FILL,
	},
	backRows: {
		flex: FLEX.FILL,
		gap: SPACING.S6,
		marginTop: SPACING.S4,
	},
	backSplit: {
		flexDirection: FLEX.ROW,
		gap: SPACING.S16,
	},
	backSplitCol: {
		flex: FLEX.FILL,
	},
	backValue: {
		color: "#F5F5F7",
		fontSize: FONT_SIZE.S13,
		fontVariant: [FONT_VARIANT.TABULAR_NUMS],
		fontWeight: FONT_WEIGHT.BOLD,
	},
	badge: {
		borderColor: "#FFFFFF",
		borderRadius: RADIUS.S4,
		borderWidth: BORDER.THIN,
		paddingHorizontal: SPACING.S4,
		paddingVertical: SPACING.S2,
	},
	bottomRow: {
		alignItems: ALIGN.END,
		flexDirection: FLEX.ROW,
		gap: SPACING.S16,
		justifyContent: ALIGN.SPACE_BETWEEN,
	},
	card: {
		aspectRatio: CARD_ASPECT_RATIO,
	},
	chip: {
		backgroundColor: "#D8C26A",
		borderColor: "#A68F3F",
		borderRadius: RADIUS.S5,
		borderWidth: BORDER.THIN,
		height: 26,
		justifyContent: ALIGN.CENTER,
		overflow: "hidden",
		width: 34,
	},
	chipFork: {
		alignSelf: ALIGN.CENTER,
		borderColor: "#A68F3F",
		borderLeftWidth: BORDER.THIN,
		borderRightWidth: BORDER.THIN,
		height: 14,
		position: POSITION.ABSOLUTE,
		width: 22,
	},
	chipLine: {
		alignSelf: ALIGN.CENTER,
		backgroundColor: "#A68F3F",
		height: BORDER.THIN,
		position: POSITION.ABSOLUTE,
		width: "100%",
	},
	circle: {
		borderRadius: RADIUS.PILL,
		height: 18,
		opacity: 0.92,
		width: 18,
	},
	circleOverlap: {
		marginLeft: -8,
	},
	circlesRow: {
		alignItems: ALIGN.CENTER,
		flexDirection: FLEX.ROW,
	},
	copyBtn: {
		padding: SPACING.S4,
	},
	cvvBox: {
		alignItems: ALIGN.CENTER,
		backgroundColor: "#FFFFFF",
		borderRadius: RADIUS.S4,
		justifyContent: ALIGN.CENTER,
		minWidth: 48,
		paddingHorizontal: SPACING.S8,
		paddingVertical: SPACING.S3,
	},
	cvvText: {
		color: "#111111",
		fontSize: FONT_SIZE.S13,
		fontVariant: [FONT_VARIANT.TABULAR_NUMS],
		fontWeight: FONT_WEIGHT.BOLD,
	},
	disc: {
		borderRadius: RADIUS.PILL,
		height: 12,
		opacity: 0.95,
		width: 12,
	},
	docStripeSeg: {
		flex: FLEX.FILL,
	},
	edgeStripeTop: {
		flexDirection: FLEX.ROW,
		height: 5,
		marginBottom: SPACING.S8,
		marginHorizontal: -SPACING.S16,
		marginTop: -SPACING.S16,
	},
	emblemBalance: {
		width: 34,
	},
	emblemCenter: {
		alignItems: ALIGN.CENTER,
		flex: FLEX.FILL,
	},
	emblemRow: {
		alignItems: ALIGN.CENTER,
		flexDirection: FLEX.ROW,
	},
	footerText: {
		alignSelf: ALIGN.CENTER,
		color: "#9E1B32",
		fontSize: FONT_SIZE.S11,
		fontWeight: FONT_WEIGHT.BOLD,
		marginTop: SPACING.S8,
	},
	headerTextCenter: {
		fontSize: FONT_SIZE.S13,
		textAlign: ALIGN.CENTER,
	},
	headerTextSide: {
		fontSize: FONT_SIZE.S9,
		fontWeight: FONT_WEIGHT.BOLD,
		letterSpacing: LETTER_SPACING.WIDE,
	},
	numberCentered: {
		alignSelf: ALIGN.CENTER,
	},
	numberRight: {
		alignSelf: ALIGN.END,
	},
	subHeaderText: {
		fontSize: FONT_SIZE.S10,
		fontStyle: "italic",
		fontWeight: FONT_WEIGHT.BOLD,
		marginTop: -SPACING.S4,
	},
	face: {
		backfaceVisibility: "hidden",
		borderRadius: RADIUS.S16,
		overflow: "hidden",
		position: POSITION.ABSOLUTE,
		top: 0,
		bottom: 0,
		left: 0,
		right: 0,
	},
	facePadding: {
		flex: FLEX.FILL,
		justifyContent: ALIGN.SPACE_BETWEEN,
		padding: SPACING.S16,
	},
	fieldValue: {
		color: "#FFFFFF",
		fontSize: FONT_SIZE.S12,
		fontWeight: FONT_WEIGHT.BOLD,
		letterSpacing: LETTER_SPACING.RELAXED,
	},
	fieldValueLight: {
		color: "#1A1A1A",
		fontSize: FONT_SIZE.S12,
		fontWeight: FONT_WEIGHT.BOLD,
		letterSpacing: LETTER_SPACING.RELAXED,
	},
	headerText: {
		flex: FLEX.FILL,
		fontSize: FONT_SIZE.S10,
		fontWeight: FONT_WEIGHT.BOLD,
		letterSpacing: LETTER_SPACING.WIDE,
	},
	holder: {
		flex: FLEX.FILL,
		flexShrink: FLEX.SHRINK,
	},
	innerFrame: {
		borderColor: "#1A1A1A33",
		borderRadius: RADIUS.S12,
		borderWidth: BORDER.THIN,
		bottom: SPACING.S6,
		left: SPACING.S6,
		position: POSITION.ABSOLUTE,
		right: SPACING.S6,
		top: SPACING.S6,
	},
	mark: {
		alignItems: ALIGN.CENTER,
		flexDirection: FLEX.ROW,
		flexShrink: FLEX.SHRINK,
		gap: SPACING.S6,
		minWidth: 0,
	},
	medallion: {
		alignItems: ALIGN.CENTER,
		borderColor: "#3A3A3A",
		borderRadius: RADIUS.PILL,
		borderWidth: 1.5,
		height: 52,
		justifyContent: ALIGN.CENTER,
		width: 42,
	},
	medallionArt: {
		height: "100%",
		width: "100%",
	},
	medallionInner: {
		alignItems: ALIGN.CENTER,
		borderColor: "#3A3A3A",
		borderRadius: RADIUS.PILL,
		borderWidth: BORDER.THIN,
		height: 44,
		justifyContent: ALIGN.CENTER,
		overflow: "hidden",
		width: 34,
	},
	markText: {
		flexShrink: FLEX.SHRINK,
		fontSize: FONT_SIZE.S13,
		fontWeight: FONT_WEIGHT.BLACK,
		letterSpacing: LETTER_SPACING.WIDE,
	},
	italicMarkText: {
		fontStyle: "italic",
	},
	dinersRing: {
		alignItems: ALIGN.CENTER,
		backgroundColor: "#0C8ACA",
		borderRadius: RADIUS.PILL,
		height: 18,
		justifyContent: ALIGN.CENTER,
		width: 18,
	},
	dinersText: {
		color: "#FFFFFF",
		fontSize: FONT_SIZE.S9,
		fontWeight: FONT_WEIGHT.BLACK,
	},
	visaBox: {
		alignItems: ALIGN.CENTER,
		backgroundColor: "#FFFFFF",
		borderRadius: RADIUS.S4,
		flexDirection: FLEX.ROW,
		gap: SPACING.S3,
		paddingHorizontal: SPACING.S6,
		paddingVertical: SPACING.S3,
	},
	visaFlag: {
		backgroundColor: "#F7A600",
		borderTopLeftRadius: RADIUS.S5,
		height: 7,
		transform: [{ skewX: "-24deg" }],
		width: 10,
	},
	visaText: {
		color: "#1A1F71",
		fontSize: FONT_SIZE.S13,
		fontStyle: "italic",
		fontWeight: FONT_WEIGHT.BLACK,
		letterSpacing: LETTER_SPACING.WIDE,
	},
	amexBox: {
		alignItems: ALIGN.CENTER,
		backgroundColor: "#2E77BC",
		borderRadius: RADIUS.S5,
		justifyContent: ALIGN.CENTER,
		paddingHorizontal: SPACING.S6,
		paddingVertical: SPACING.S3,
	},
	amexText: {
		color: "#FFFFFF",
		fontSize: FONT_SIZE.S9,
		fontWeight: FONT_WEIGHT.BLACK,
		letterSpacing: LETTER_SPACING.WIDE,
	},
	rupayMark: {
		height: 16,
		width: 14,
	},
	rupayTriGreen: {
		borderBottomColor: "transparent",
		borderBottomWidth: 8,
		borderLeftColor: "#1B9B4B",
		borderLeftWidth: 13,
		borderTopColor: "transparent",
		borderTopWidth: 8,
		height: 0,
		left: 0,
		position: POSITION.ABSOLUTE,
		top: 0,
		width: 0,
	},
	rupayTriOrange: {
		borderBottomColor: "transparent",
		borderBottomWidth: 6,
		borderLeftColor: "#F26F21",
		borderLeftWidth: 9,
		borderTopColor: "transparent",
		borderTopWidth: 6,
		height: 0,
		left: 0,
		position: POSITION.ABSOLUTE,
		top: 0,
		width: 0,
	},
	number: {
		color: "#F5F5F7",
		fontSize: FONT_SIZE.S16,
		fontVariant: [FONT_VARIANT.TABULAR_NUMS],
		fontWeight: FONT_WEIGHT.BOLD,
		letterSpacing: 1.4,
	},
	numberLight: {
		color: "#1A1A1A",
		fontSize: FONT_SIZE.S16,
		fontVariant: [FONT_VARIANT.TABULAR_NUMS],
		fontWeight: FONT_WEIGHT.BOLD,
		letterSpacing: 1.4,
	},
	signRow: {
		alignItems: ALIGN.CENTER,
		flexDirection: FLEX.ROW,
		gap: SPACING.S8,
		marginTop: SPACING.S4,
	},
	signStrip: {
		backgroundColor: "#E8E8E8",
		flex: FLEX.FILL,
		height: 14,
	},
	magStripe: {
		backgroundColor: "#000000",
		height: 16,
		marginHorizontal: -SPACING.S16,
	},
	stripeBar: {
		height: 14,
		marginRight: 2,
		width: 4,
	},
	topRow: {
		alignItems: ALIGN.CENTER,
		flexDirection: FLEX.ROW,
		justifyContent: ALIGN.SPACE_BETWEEN,
	},
});

export default PaymentCard;
