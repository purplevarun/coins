import type { Animated } from "react-native";

type MarqueeState = {
	animation?: Animated.CompositeAnimation;
	boxWidth: number;
	textWidth: number;
	translateX: Animated.Value;
};

export default MarqueeState;
