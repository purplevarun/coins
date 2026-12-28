import type CardNetwork from "@/types/CardNetwork";
import type CardNetworkId from "@/types/CardNetworkId";
import type CardType from "@/types/CardType";

type CardProduct = Readonly<{
	cardType?: CardType;
	namePattern: RegExp;
	network?: CardNetworkId;
	theme: CardNetwork;
}>;

export type { CardProduct as default };
