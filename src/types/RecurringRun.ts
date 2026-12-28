type RecurringRun = Readonly<{
	id: string;
	recurringId: string;
	transactionId: string;
	scheduledAt: number;
	createdAt: number;
	updatedAt: number;
}>;

export type { RecurringRun as default };
