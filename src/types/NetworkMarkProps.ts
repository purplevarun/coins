import type CardNetwork from "@/types/CardNetwork";
import type CardNetworkMark from "@/types/CardNetworkMark";

type NetworkMarkProps = Pick<CardNetwork, "accent" | "label"> &
	Readonly<{
		mark?: CardNetworkMark;
	}>;

export type { NetworkMarkProps as default };
