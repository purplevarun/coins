import type RecurringFrequency from "@/types/RecurringFrequency";
import type TransactionClassification from "@/types/TransactionClassification";
import type TransactionType from "@/types/TransactionType";

type RecurringRuleInput = Readonly<{
	id?: string;
	classification: TransactionClassification;
	type: TransactionType;
	amount: string;
	toAmount?: string;
	sourceId: string;
	destinationSourceId?: string;
	categoryId?: string;
	investmentId?: string;
	frequency: RecurringFrequency;
	firstDue: number;
	reason?: string;
}>;

export type { RecurringRuleInput as default };
