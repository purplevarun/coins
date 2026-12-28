import type Ionicons from "@expo/vector-icons/Ionicons";
import type { ComponentProps } from "react";

type HeaderMenuItem = Readonly<{
	label: string;
	icon: ComponentProps<typeof Ionicons>["name"];
	onPress: () => void;
	isActive?: boolean;
	isDanger?: boolean;
	isDisabled?: boolean;
}>;

export type { HeaderMenuItem as default };
