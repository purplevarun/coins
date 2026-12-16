import type Transaction from "@/types/Transaction";

type TransactionCardProps = Readonly<{
	transaction: Transaction;
	categoryId?: string;
	isCompact?: boolean;
	onPress: () => void;
	onLongPress?: () => void;
}>;

export type { TransactionCardProps as default };
