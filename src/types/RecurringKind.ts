import type financeConstants from "@/constants/financeConstants";

type RecurringKind = keyof typeof financeConstants.RECURRING_KINDS;

export type { RecurringKind as default };
