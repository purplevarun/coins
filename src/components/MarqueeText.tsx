import { useEffect, useMemo, useRef } from "react";
import { Animated, ScrollView, StyleSheet, View } from "react-native";

import CustomText from "@/components/CustomText";
import styleConstants from "@/constants/styleConstants";
import type MarqueeState from "@/types/MarqueeState";
import type MarqueeTextProps from "@/types/MarqueeTextProps";

const { ALIGN, FLEX, OVERFLOW } = styleConstants;

const MARQUEE_EDGE_DELAY_MS = 1400;
const MARQUEE_MS_PER_PX = 24;

const MarqueeText = ({
	children,
	containerStyle,
	isCentered = false,
	style,
	...props
}: MarqueeTextProps): React.JSX.Element => {
	const marqueeRef = useRef<MarqueeState | null>(null);
	const marquee = useMemo(
		() =>
			(marqueeRef.current ??= {
				boxWidth: 0,
				textWidth: 0,
				translateX: new Animated.Value(0),
			}),
		[],
	);

	const updateMarquee = (
		key: "boxWidth" | "textWidth",
		width: number,
	): void => {
		marquee[key] = width;
		marquee.animation?.stop();
		marquee.animation = undefined;
		marquee.translateX.setValue(0);
		const overflow = marquee.textWidth - marquee.boxWidth;
		if (overflow <= 0) return;
		marquee.animation = Animated.loop(
			Animated.sequence([
				Animated.delay(MARQUEE_EDGE_DELAY_MS),
				Animated.timing(marquee.translateX, {
					toValue: -overflow,
					duration: overflow * MARQUEE_MS_PER_PX,
					useNativeDriver: true,
				}),
				Animated.delay(MARQUEE_EDGE_DELAY_MS),
				Animated.timing(marquee.translateX, {
					toValue: 0,
					duration: overflow * MARQUEE_MS_PER_PX,
					useNativeDriver: true,
				}),
			]),
		);
		marquee.animation.start();
	};

	useEffect(() => () => marquee.animation?.stop(), [marquee]);

	return (
		<View
			onLayout={(event) =>
				updateMarquee("boxWidth", event.nativeEvent.layout.width)
			}
			style={[styles.box, containerStyle]}
		>
			<ScrollView
				contentContainerStyle={
					isCentered ? styles.centeredTrack : undefined
				}
				horizontal
				scrollEnabled={false}
				showsHorizontalScrollIndicator={false}
			>
				<Animated.View
					style={[
						styles.track,
						{ transform: [{ translateX: marquee.translateX }] },
					]}
				>
					<CustomText
						numberOfLines={1}
						onLayout={(event) =>
							updateMarquee(
								"textWidth",
								event.nativeEvent.layout.width,
							)
						}
						style={[styles.text, style]}
						{...props}
					>
						{children}
					</CustomText>
				</Animated.View>
			</ScrollView>
		</View>
	);
};

const styles = StyleSheet.create({
	box: {
		flex: FLEX.FILL,
		minWidth: 0,
		overflow: OVERFLOW.HIDDEN,
		justifyContent: ALIGN.CENTER,
	},
	centeredTrack: {
		flexGrow: FLEX.FILL,
		justifyContent: ALIGN.CENTER,
	},
	text: {
		includeFontPadding: false,
	},
	track: {
		flexDirection: FLEX.ROW,
		alignSelf: ALIGN.START,
		alignItems: ALIGN.CENTER,
	},
});

export default MarqueeText;
