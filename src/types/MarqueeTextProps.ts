import type { StyleProp, TextProps, ViewStyle } from "react-native";

type MarqueeTextProps = Readonly<
	TextProps & {
		containerStyle?: StyleProp<ViewStyle>;
		isCentered?: boolean;
	}
>;

export type { MarqueeTextProps as default };
