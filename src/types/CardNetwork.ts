import type CardNetworkId from "@/types/CardNetworkId";
import type CardNetworkMark from "@/types/CardNetworkMark";

type CardNetwork = Readonly<{
	id: CardNetworkId;
	label: string;
	colors: readonly [string, string];
	accent: string;
	header?: string;
	headerCenter?: boolean;
	headerColor?: string;
	headerLabel?: string;
	headerRight?: string;
	subHeader?: string;
	footerText?: string;
	centerEmblem?: boolean;
	frame?: boolean;
	numberCenter?: boolean;
	numberRight?: boolean;
	numberColor?: string;
	light?: boolean;
	topStripe?: readonly [string, string, string];
	mark?: CardNetworkMark;
}>;

export type { CardNetwork as default };
