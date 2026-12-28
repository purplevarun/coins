import financeConstants from "@/constants/financeConstants";
import AppError from "@/errors/AppError";
import financeRepository from "@/repositories/financeRepository";
import transactionService from "@/services/transactionService";
import type RecurringFrequency from "@/types/RecurringFrequency";
import type RecurringKind from "@/types/RecurringKind";
import type RecurringRule from "@/types/RecurringRule";
import type RecurringRuleInput from "@/types/RecurringRuleInput";
import dateUtils from "@/utils/date";
import createId from "@/utils/id";
import moneyUtils from "@/utils/money";
import type { SQLiteDatabase } from "expo-sqlite";

const {
	createRecurringRunRow,
	deleteRecurringRuleRow,
	getDueRecurringRuleRows,
	getRecurringRuleRow,
	getRecurringRuleRows,
	getRecurringRunRow,
	upsertRecurringRuleRow,
} = financeRepository;
const { saveTransaction } = transactionService;
const { RECURRING_KIND_LABELS } = financeConstants;
const { formatDate } = dateUtils;
const { normalizeMoney } = moneyUtils;

const getRecurringRules = async (
	database: SQLiteDatabase,
): Promise<readonly RecurringRule[]> => getRecurringRuleRows(database);

const getRecurringRule = async (
	database: SQLiteDatabase,
	id: string,
): Promise<RecurringRule | null> => getRecurringRuleRow(database, id);

const getRecurringKind = (rule: RecurringRule): RecurringKind =>
	rule.type === "TRANSFER"
		? "TRANSFER"
		: (`${rule.classification}_${rule.type}` as RecurringKind);

const getRecurringKindLabel = (rule: RecurringRule): string =>
	RECURRING_KIND_LABELS[getRecurringKind(rule)];

const saveRecurringRule = async (
	database: SQLiteDatabase,
	input: RecurringRuleInput,
): Promise<string> => {
	if (!input.sourceId) {
		throw new AppError("SOURCE_REQUIRED", "Select a source.");
	}
	const isTransfer = input.type === "TRANSFER";
	const isInvestment = input.classification === "INVESTMENT";
	let destinationSourceId: string | null = null;
	let categoryId: string | null = null;
	let investmentId: string | null = null;
	if (isTransfer) {
		if (!input.destinationSourceId) {
			throw new AppError(
				"DESTINATION_REQUIRED",
				"Select a destination source.",
			);
		}
		if (input.destinationSourceId === input.sourceId) {
			throw new AppError(
				"SAME_TRANSFER_SOURCE",
				"Transfer sources must be different.",
			);
		}
		destinationSourceId = input.destinationSourceId;
	} else if (isInvestment) {
		if (!input.investmentId) {
			throw new AppError("INVESTMENT_REQUIRED", "Select an investment.");
		}
		investmentId = input.investmentId;
	} else {
		if (!input.categoryId) {
			throw new AppError("CATEGORY_REQUIRED", "Select a category.");
		}
		categoryId = input.categoryId;
	}
	const amount = normalizeMoney(input.amount);
	const now = Date.now();
	const existing = input.id
		? await getRecurringRuleRow(database, input.id)
		: null;
	const ruleId = input.id ?? createId();
	await upsertRecurringRuleRow(database, {
		id: ruleId,
		classification: input.classification,
		type: input.type,
		amount,
		toAmount:
			isTransfer && input.toAmount
				? normalizeMoney(input.toAmount)
				: null,
		sourceId: input.sourceId,
		destinationSourceId,
		categoryId,
		investmentId,
		frequency: input.frequency,
		dueDay: new Date(input.firstDue).getDate(),
		nextDue: input.firstDue,
		reason: input.reason?.trim() ?? "",
		createdAt: existing?.createdAt ?? now,
		updatedAt: now,
	});
	return ruleId;
};

const deleteRecurringRule = async (
	database: SQLiteDatabase,
	id: string,
): Promise<void> => deleteRecurringRuleRow(database, id);

const advanceDueDate = (
	due: number,
	frequency: RecurringFrequency,
	dueDay: number,
): number => {
	const date = new Date(due);
	if (frequency === "WEEKLY") {
		date.setDate(date.getDate() + 7);
		return date.getTime();
	}
	const next = new Date(
		date.getFullYear(),
		date.getMonth() + 1,
		1,
		date.getHours(),
		date.getMinutes(),
		date.getSeconds(),
		date.getMilliseconds(),
	);
	const daysInMonth = new Date(
		next.getFullYear(),
		next.getMonth() + 1,
		0,
	).getDate();
	next.setDate(Math.min(dueDay, daysInMonth));
	return next.getTime();
};

const runDueRecurring = async (
	database: SQLiteDatabase,
	now: number = Date.now(),
): Promise<number> => {
	const today = new Date(now);
	const tomorrowStart = new Date(
		today.getFullYear(),
		today.getMonth(),
		today.getDate() + 1,
	).getTime();
	const dueRules = await getDueRecurringRuleRows(database, tomorrowStart);
	let created = 0;
	for (const rule of dueRules) {
		let nextDue = rule.nextDue;
		let advanced = false;
		while (nextDue < tomorrowStart) {
			if (!(await getRecurringRunRow(database, rule.id, nextDue))) {
				try {
					const transactionId = await saveTransaction(database, {
						classification: rule.classification,
						type: rule.type,
						isApplicable: true,
						sourceId: rule.sourceId,
						destinationSourceId:
							rule.destinationSourceId ?? undefined,
						categoryId: rule.categoryId ?? undefined,
						investmentId: rule.investmentId ?? undefined,
						amount: rule.amount,
						toAmount: rule.toAmount ?? undefined,
						reason:
							rule.reason ||
							`Recurring trxn on ${formatDate(nextDue)}`,
						transactionAt: nextDue,
					});
					const timestamp = Date.now();
					await createRecurringRunRow(database, {
						id: createId(),
						recurringId: rule.id,
						transactionId,
						scheduledAt: nextDue,
						createdAt: timestamp,
						updatedAt: timestamp,
					});
					created += 1;
				} catch (error: unknown) {
					console.warn("Recurring transaction failed.", error);
					break;
				}
			}
			nextDue = advanceDueDate(nextDue, rule.frequency, rule.dueDay);
			advanced = true;
		}
		if (advanced) {
			await upsertRecurringRuleRow(database, {
				...rule,
				nextDue,
				updatedAt: Date.now(),
			});
		}
	}
	return created;
};

const recurringService = {
	deleteRecurringRule,
	getRecurringKind,
	getRecurringKindLabel,
	getRecurringRule,
	getRecurringRules,
	runDueRecurring,
	saveRecurringRule,
};

export default recurringService;
