import type financeConstants from "@/constants/financeConstants";

type RecurringFrequency =
	(typeof financeConstants.RECURRING_FREQUENCIES)[number];

export type { RecurringFrequency as default };
