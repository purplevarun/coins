type CardBrandEl =
	| Readonly<{
			text: string;
			color: string;
			bold?: boolean;
			boxed?: boolean;
			dot?: string;
			italic?: boolean;
			outline?: string;
			sub?: string;
			underline?: string;
	  }>
	| Readonly<{ mark: true; sub?: string }>;

export type { CardBrandEl as default };
