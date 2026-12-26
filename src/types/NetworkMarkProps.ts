import type CardNetwork from "@/types/CardNetwork";
import type CardNetworkMark from "@/types/CardNetworkMark";

type NetworkMarkProps = Pick<CardNetwork, "accent" | "label"> &
	Readonly<{
		compact?: boolean;
		mark?: CardNetworkMark;
	}>;

export type { NetworkMarkProps as default };
