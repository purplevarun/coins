import type RecurringFrequency from "@/types/RecurringFrequency";
import type TransactionClassification from "@/types/TransactionClassification";
import type TransactionType from "@/types/TransactionType";

type RecurringRule = Readonly<{
	id: string;
	classification: TransactionClassification;
	type: TransactionType;
	amount: string;
	toAmount: string | null;
	sourceId: string;
	destinationSourceId: string | null;
	categoryId: string | null;
	investmentId: string | null;
	frequency: RecurringFrequency;
	dueDay: number;
	nextDue: number;
	reason: string;
	createdAt: number;
	updatedAt: number;
	sourceName: string;
	sourceCurrencyCode: string;
	destinationSourceName: string | null;
	destinationCurrencyCode: string | null;
	categoryName: string | null;
	investmentName: string | null;
}>;

export type { RecurringRule as default };
