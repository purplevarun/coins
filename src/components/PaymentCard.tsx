import Ionicons from "@expo/vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";
import { useMemo, useRef } from "react";
import { Animated, Image, Pressable, StyleSheet, View } from "react-native";

import CustomText from "@/components/CustomText";
import MarqueeText from "@/components/MarqueeText";
import MESSAGES from "@/constants/messageConstants";
import styleConstants from "@/constants/styleConstants";
import type BrandElementProps from "@/types/BrandElementProps";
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
const CARD_NUMBER_GROUP_SIZES: Record<number, readonly number[]> = {
	14: [4, 6, 4],
	15: [4, 6, 5],
};

const splitCardGroups = (digits: string): string[] => {
	const pattern = CARD_NUMBER_GROUP_SIZES[digits.length];
	if (!pattern) return digits.match(/.{1,4}/g) ?? [];
	const groups: string[] = [];
	let offset = 0;
	for (const size of pattern) {
		groups.push(digits.slice(offset, offset + size));
		offset += size;
	}
	return groups.filter(Boolean);
};

const formatCardGroups = (cardNumber: string, isRevealed: boolean): string => {
	const groups = splitCardGroups(cardNumber.replace(/\s+/g, ""));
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
	compact = false,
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
					adjustsFontSizeToFit
					minimumFontScale={0.8}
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
				<CustomText
					adjustsFontSizeToFit
					minimumFontScale={0.8}
					numberOfLines={1}
					style={styles.visaText}
				>
					{label}
				</CustomText>
			</View>
		) : null}
		{mark?.kind === "amex" ? (
			<View style={styles.amexBox}>
				<CustomText
					adjustsFontSizeToFit
					minimumFontScale={0.8}
					numberOfLines={1}
					style={styles.amexText}
				>
					AMERICAN
				</CustomText>
				<CustomText
					adjustsFontSizeToFit
					minimumFontScale={0.8}
					numberOfLines={1}
					style={styles.amexText}
				>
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
		label &&
		!compact ? (
			<CustomText
				adjustsFontSizeToFit
				minimumFontScale={0.8}
				numberOfLines={1}
				style={[
					styles.markText,
					{ color: accent },
					mark?.kind === "diners" || mark?.kind === "rupay"
						? styles.italicMarkText
						: null,
				]}
			>
				{label}
			</CustomText>
		) : null}
	</View>
);

const BrandElement = ({
	el,
	accent,
	label,
	mark,
}: BrandElementProps): React.JSX.Element | null => {
	if (!el) return null;
	if ("mark" in el) {
		return (
			<View style={styles.brandMarkCol}>
				<NetworkMark
					accent={accent}
					compact
					label={label}
					mark={mark}
				/>
				{el.sub ? (
					<CustomText
						adjustsFontSizeToFit
						minimumFontScale={0.8}
						numberOfLines={1}
						style={[styles.brandSub, { color: accent }]}
					>
						{el.sub}
					</CustomText>
				) : null}
			</View>
		);
	}
	const outlineStyle = el.outline
		? {
				textShadowColor: el.outline,
				textShadowOffset: { height: 0, width: 0 },
				textShadowRadius: 2,
			}
		: null;
	return (
		<View style={styles.brandRow}>
			{el.dot ? (
				<View style={[styles.brandDot, { backgroundColor: el.dot }]} />
			) : null}
			<View>
				<View style={el.boxed ? styles.brandBox : styles.brandRow}>
					<CustomText
						adjustsFontSizeToFit
						minimumFontScale={0.8}
						numberOfLines={1}
						style={[
							styles.brandText,
							{ color: el.color },
							outlineStyle,
							el.bold ? { fontWeight: FONT_WEIGHT.BOLD } : null,
							el.italic ? { fontStyle: "italic" } : null,
							el.underline
								? {
										textDecorationColor: el.underline,
										textDecorationLine: "underline",
									}
								: null,
						]}
					>
						{el.text}
					</CustomText>
				</View>
				{el.sub ? (
					<CustomText
						adjustsFontSizeToFit
						minimumFontScale={0.8}
						numberOfLines={1}
						style={[
							styles.brandSub,
							{ color: el.color },
							outlineStyle,
						]}
					>
						{el.sub}
					</CustomText>
				) : null}
			</View>
		</View>
	);
};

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
				<CustomText
					adjustsFontSizeToFit
					minimumFontScale={0.8}
					numberOfLines={1}
					style={styles.backValue}
				>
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
	const brand = network.brand;
	const maskedNumber = formatCardGroups(card.cardNumber, isRevealed);
	const fullNumber = formatCardGroups(card.cardNumber, true);
	const backColors: readonly [string, string] =
		network.backColors ??
		(network.light
			? ["#1E1E26", "#0A0A0D"]
			: [network.colors[1], "#0A0A0D"]);
	const chipEl = (tone: "gold" | "silver" = "gold"): React.JSX.Element => (
		<View
			style={[styles.chip, tone === "silver" ? styles.chipSilver : null]}
		>
			<View
				style={[
					styles.chipLine,
					tone === "silver" ? styles.chipLineSilver : null,
				]}
			/>
			<View
				style={[
					styles.chipFork,
					tone === "silver" ? styles.chipForkSilver : null,
				]}
			/>
		</View>
	);
	const hasTopSlots = !!(brand?.topLeft ?? brand?.topRight);
	const headerTint = network.headerColor ?? network.accent;
	const detailRows = (
		[
			[MESSAGES.VAULT.HOLDER_NAME, card.holderName],
			[MESSAGES.VAULT.FATHER_NAME, card.fatherName],
			[MESSAGES.VAULT.DATE_OF_BIRTH, card.dob],
			[MESSAGES.VAULT.GENDER, card.gender],
		] as const
	).filter(([, value]) => value !== "");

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
					style={[
						styles.facePadding,
						brand?.sideLabel ? styles.sideLabelPadding : null,
					]}
				>
					{brand?.motif === "chevrons" ? (
						<>
							<View
								style={[styles.motifTri, styles.motifTriOuter]}
							/>
							<View
								style={[styles.motifTri, styles.motifTriMid]}
							/>
							<View
								style={[styles.motifTri, styles.motifTriInner]}
							/>
						</>
					) : null}
					{brand?.motif === "arcs" ? (
						<>
							<View
								style={[styles.motifArc, styles.motifArcOuter]}
							/>
							<View
								style={[styles.motifArc, styles.motifArcMid]}
							/>
							<View
								style={[styles.motifArc, styles.motifArcInner]}
							/>
						</>
					) : null}
					{brand?.motif === "nib" ? (
						<View style={styles.motifNib} />
					) : null}
					{brand?.motif === "bags" ? (
						<>
							<View style={[styles.motifBag, styles.motifBagA]} />
							<View style={[styles.motifBag, styles.motifBagB]} />
							<View style={[styles.motifBag, styles.motifBagC]} />
						</>
					) : null}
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
					{brand?.band ? (
						<LinearGradient
							colors={[...brand.band.colors]}
							end={{ x: 1, y: 0 }}
							start={{ x: 0, y: 0 }}
							style={styles.bandRow}
						>
							{BrandElement({
								accent: network.accent,
								el: brand.band.left,
								label: network.label,
								mark: network.mark,
							})}
							<View style={styles.holder} />
							{BrandElement({
								accent: network.accent,
								el: brand.band.right,
								label: network.label,
								mark: network.mark,
							})}
						</LinearGradient>
					) : null}
					{!brand?.band ? (
						<View style={styles.topRow}>
							{hasTopSlots ? (
								<>
									{BrandElement({
										accent: network.accent,
										el: brand?.topLeft,
										label: network.label,
										mark: network.mark,
									})}
									<View style={styles.holder} />
									{BrandElement({
										accent: network.accent,
										el: brand?.topRight,
										label: network.label,
										mark: network.mark,
									})}
								</>
							) : (
								<>
									{network.header ? (
										<CustomText
											adjustsFontSizeToFit
											minimumFontScale={0.8}
											numberOfLines={1}
											style={[
												network.headerRight
													? styles.headerTextSide
													: styles.headerText,
												network.headerCenter
													? styles.headerTextCenter
													: null,
												{ color: headerTint },
											]}
										>
											{network.header}
										</CustomText>
									) : !isIdentity ? (
										chipEl()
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
													? (network.headerLabel ??
														network.label)
													: network.label
											}
											mark={network.mark}
										/>
									) : null}
									{network.headerRight ? (
										<>
											<View style={styles.holder} />
											<CustomText
												adjustsFontSizeToFit
												minimumFontScale={0.8}
												numberOfLines={1}
												style={[
													styles.headerTextSide,
													{ color: headerTint },
												]}
											>
												{network.headerRight}
											</CustomText>
										</>
									) : null}
								</>
							)}
						</View>
					) : null}
					{network.centerEmblem ? (
						<View style={styles.emblemRow}>
							{chipEl()}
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
							adjustsFontSizeToFit
							minimumFontScale={0.8}
							numberOfLines={1}
							style={[
								styles.subHeaderText,
								{ color: headerTint },
							]}
						>
							{network.subHeader}
						</CustomText>
					) : null}
					{detailRows.length ? (
						<View style={styles.detailsBlock}>
							{detailRows.map(([label, value]) => (
								<View key={label} style={styles.detailCell}>
									<CustomText
										style={
											isLight
												? styles.detailLabelLight
												: styles.detailLabel
										}
									>
										{label}
									</CustomText>
									<CustomText
										adjustsFontSizeToFit
										minimumFontScale={0.8}
										numberOfLines={1}
										style={
											isLight
												? styles.detailValueLight
												: styles.detailValue
										}
									>
										{value}
									</CustomText>
								</View>
							))}
						</View>
					) : null}
					{brand?.chip === "mid-left" ||
					brand?.chip === "mid-right" ? (
						<View
							style={[
								styles.chipRow,
								brand.chip === "mid-right"
									? styles.chipRowRight
									: null,
							]}
						>
							{chipEl(brand.chipTone)}
						</View>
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
						<View style={styles.bottomLeftCol}>
							{BrandElement({
								accent: network.accent,
								el: brand?.bottomLeft,
								label: network.label,
								mark: network.mark,
							})}
							{detailRows.length === 0 ? (
								<MarqueeText
									style={[
										isLight
											? styles.fieldValueLight
											: styles.fieldValue,
										network.nameColor
											? { color: network.nameColor }
											: null,
									]}
								>
									{card.name || MESSAGES.VAULT.NO_USERNAME}
								</MarqueeText>
							) : null}
						</View>
						{BrandElement({
							accent: network.accent,
							el: brand?.bottomRight,
							label: network.label,
							mark: network.mark,
						})}
					</View>
					{network.footerText ? (
						<CustomText
							adjustsFontSizeToFit
							minimumFontScale={0.8}
							numberOfLines={1}
							style={styles.footerText}
						>
							{network.footerText}
						</CustomText>
					) : null}
					{brand?.center && "text" in brand.center ? (
						<CustomText
							adjustsFontSizeToFit
							minimumFontScale={0.8}
							numberOfLines={1}
							style={[
								styles.centerWord,
								{ color: brand.center.color },
							]}
						>
							{brand.center.text}
						</CustomText>
					) : null}
					{brand?.sideLabel ? (
						<View style={styles.sideLabelWrap}>
							<CustomText
								adjustsFontSizeToFit
								minimumFontScale={0.6}
								numberOfLines={1}
								style={styles.sideLabel}
							>
								{brand.sideLabel}
							</CustomText>
						</View>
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
								{network.mark || network.label ? (
									<View style={styles.backMarkCol}>
										<NetworkMark
											accent={network.accent}
											compact
											label={network.label}
											mark={network.mark}
										/>
									</View>
								) : null}
							</View>
						) : null}
					</View>
					{isIdentity ? (
						<View style={styles.backFooter}>
							<NetworkMark
								accent={network.accent}
								label={network.label}
								mark={network.mark}
							/>
						</View>
					) : null}
				</LinearGradient>
			</Animated.View>
		</Pressable>
	);
};

const styles = StyleSheet.create({
	bandRow: {
		alignItems: ALIGN.CENTER,
		flexDirection: FLEX.ROW,
		marginBottom: SPACING.S8,
		marginHorizontal: -SPACING.S16,
		marginTop: -SPACING.S16,
		padding: SPACING.S16,
	},
	bottomLeftCol: {
		flex: FLEX.FILL,
		minWidth: 0,
	},
	brandBox: {
		borderColor: "#FFFFFF",
		borderRadius: RADIUS.S4,
		borderWidth: BORDER.THIN,
		paddingHorizontal: SPACING.S4,
		paddingVertical: SPACING.S2,
	},
	brandDot: {
		borderRadius: RADIUS.PILL,
		height: 9,
		width: 9,
	},
	brandMarkCol: {
		alignItems: ALIGN.END,
		gap: SPACING.S2,
	},
	brandRow: {
		alignItems: ALIGN.CENTER,
		flexDirection: FLEX.ROW,
		gap: SPACING.S5,
	},
	brandSub: {
		fontSize: FONT_SIZE.S9,
		fontWeight: FONT_WEIGHT.BOLD,
		letterSpacing: LETTER_SPACING.WIDE,
	},
	brandText: {
		color: "#FFFFFF",
		flexShrink: 0,
		fontSize: FONT_SIZE.S12,
		fontWeight: FONT_WEIGHT.BOLD,
		letterSpacing: LETTER_SPACING.RELAXED,
	},
	detailLabel: {
		color: "#9A9AA0",
		fontSize: FONT_SIZE.S9,
		letterSpacing: LETTER_SPACING.WIDE,
		textTransform: TEXT_TRANSFORM.UPPERCASE,
	},
	detailLabelLight: {
		color: "#5C5C66",
		fontSize: FONT_SIZE.S9,
		letterSpacing: LETTER_SPACING.WIDE,
		textTransform: TEXT_TRANSFORM.UPPERCASE,
	},
	detailValue: {
		color: "#F4F4F7",
		fontSize: FONT_SIZE.S12,
		fontWeight: FONT_WEIGHT.BOLD,
	},
	detailValueLight: {
		color: "#1C1C22",
		fontSize: FONT_SIZE.S12,
		fontWeight: FONT_WEIGHT.BOLD,
	},
	detailCell: {
		width: "48%",
	},
	detailsBlock: {
		flexDirection: FLEX.ROW,
		flexWrap: FLEX.WRAP,
		gap: SPACING.S4,
	},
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
	backMarkCol: {
		justifyContent: ALIGN.END,
	},
	backSplit: {
		flex: FLEX.FILL,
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
	centerWord: {
		fontSize: FONT_SIZE.S30,
		left: SPACING.S16,
		letterSpacing: 2,
		opacity: 0.85,
		position: POSITION.ABSOLUTE,
		top: "40%",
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
	chipForkSilver: {
		borderColor: "#9A9AA4",
	},
	chipLineSilver: {
		backgroundColor: "#9A9AA4",
	},
	chipRow: {
		flexDirection: FLEX.ROW,
	},
	chipRowRight: {
		justifyContent: ALIGN.END,
	},
	chipSilver: {
		backgroundColor: "#D8D8DE",
		borderColor: "#9A9AA4",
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
	motifArc: {
		borderColor: "#FFFFFF",
		borderWidth: BORDER.THIN,
		opacity: 0.16,
		position: POSITION.ABSOLUTE,
	},
	motifArcInner: {
		borderRadius: 36,
		bottom: -36,
		height: 72,
		left: -36,
		width: 72,
	},
	motifArcMid: {
		borderRadius: 70,
		bottom: -70,
		height: 140,
		left: -70,
		width: 140,
	},
	motifArcOuter: {
		borderRadius: 110,
		bottom: -110,
		height: 220,
		left: -110,
		width: 220,
	},
	motifBag: {
		borderRadius: RADIUS.S4,
		height: 16,
		opacity: 0.85,
		position: POSITION.ABSOLUTE,
		width: 14,
	},
	motifBagA: {
		backgroundColor: "#F26F21",
		left: "44%",
		top: "38%",
		transform: [{ rotate: "-15deg" }],
	},
	motifBagB: {
		backgroundColor: "#1FA9A0",
		left: "52%",
		top: "36%",
		transform: [{ rotate: "12deg" }],
	},
	motifBagC: {
		backgroundColor: "#2F80ED",
		left: "48%",
		top: "46%",
		transform: [{ rotate: "-8deg" }],
	},
	motifNib: {
		backgroundColor: "#A81E54",
		borderRadius: RADIUS.S12,
		height: 110,
		position: POSITION.ABSOLUTE,
		right: -28,
		top: 6,
		transform: [{ rotate: "45deg" }],
		width: 110,
	},
	motifTri: {
		borderLeftColor: "transparent",
		borderRightColor: "transparent",
		height: 0,
		position: POSITION.ABSOLUTE,
		width: 0,
	},
	motifTriInner: {
		borderBottomColor: "#AF5566",
		borderBottomWidth: 74,
		borderLeftWidth: 58,
		borderRightWidth: 58,
		bottom: 41,
		right: 22,
	},
	motifTriMid: {
		borderBottomColor: "#964050",
		borderBottomWidth: 112,
		borderLeftWidth: 88,
		borderRightWidth: 88,
		bottom: 3,
		right: -8,
	},
	motifTriOuter: {
		borderBottomColor: "#7E2A38",
		borderBottomWidth: 160,
		borderLeftWidth: 120,
		borderRightWidth: 120,
		bottom: -45,
		right: -40,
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
	sideLabel: {
		color: "#8A8A92",
		fontSize: FONT_SIZE.S9,
		fontWeight: FONT_WEIGHT.BOLD,
		letterSpacing: LETTER_SPACING.WIDE,
		textAlign: ALIGN.CENTER,
	},
	sideLabelPadding: {
		paddingLeft: SPACING.S40,
	},
	sideLabelWrap: {
		left: -60,
		marginTop: 6,
		position: POSITION.ABSOLUTE,
		top: "50%",
		transform: [{ rotate: "-90deg" }],
		width: 170,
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
