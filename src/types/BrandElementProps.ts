import type CardBrandEl from "@/types/CardBrandEl";
import type CardNetworkMark from "@/types/CardNetworkMark";

type BrandElementProps = Readonly<{
	accent: string;
	el?: CardBrandEl;
	label: string;
	mark?: CardNetworkMark;
}>;

export type { BrandElementProps as default };
