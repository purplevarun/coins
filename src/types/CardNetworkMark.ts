type CardNetworkMark =
	| { kind: "circles"; colors: readonly [string, string] }
	| { kind: "badge" }
	| { kind: "stripes"; colors: readonly [string, string, string] }
	| { kind: "disc"; color: string }
	| { kind: "visa" }
	| { kind: "amex" }
	| { kind: "rupay" }
	| { kind: "diners" };

export type { CardNetworkMark as default };
