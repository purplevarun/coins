import type CardEntry from "@/types/CardEntry";

type PaymentCardProps = Readonly<{
	card: CardEntry;
	isRevealed?: boolean;
	onCopy?: (value: string, label: string) => void;
}>;

export type { PaymentCardProps as default };
