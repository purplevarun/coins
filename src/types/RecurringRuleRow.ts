import type RecurringRule from "@/types/RecurringRule";

type RecurringRuleRow = Omit<
	RecurringRule,
	| "categoryName"
	| "destinationCurrencyCode"
	| "destinationSourceName"
	| "investmentName"
	| "sourceCurrencyCode"
	| "sourceName"
>;

export type { RecurringRuleRow as default };
