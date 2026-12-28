import type CardBrandEl from "@/types/CardBrandEl";

type CardBrand = Readonly<{
	band?: Readonly<{
		colors: readonly [string, string];
		left?: CardBrandEl;
		right?: CardBrandEl;
	}>;
	bottomLeft?: CardBrandEl;
	bottomRight?: CardBrandEl;
	center?: CardBrandEl;
	chip?: "mid-left" | "mid-right" | "none";
	chipTone?: "gold" | "silver";
	motif?: "arcs" | "bags" | "chevrons" | "nib";
	sideLabel?: string;
	topLeft?: CardBrandEl;
	topRight?: CardBrandEl;
}>;

export type { CardBrand as default };
