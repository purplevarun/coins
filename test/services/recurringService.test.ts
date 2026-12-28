import type RecurringRule from "@/types/RecurringRule";
import type TestAsyncFunction from "@test/types/TestAsyncFunction";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
	createRecurringRunRow: vi
		.fn<TestAsyncFunction>()
		.mockResolvedValue(undefined),
	deleteRecurringRuleRow: vi
		.fn<TestAsyncFunction>()
		.mockResolvedValue(undefined),
	getDueRecurringRuleRows: vi.fn<TestAsyncFunction>().mockResolvedValue([]),
	getRecurringRuleRow: vi.fn<TestAsyncFunction>().mockResolvedValue(null),
	getRecurringRuleRows: vi.fn<TestAsyncFunction>().mockResolvedValue([]),
	getRecurringRunRow: vi.fn<TestAsyncFunction>().mockResolvedValue(null),
	upsertRecurringRuleRow: vi
		.fn<TestAsyncFunction>()
		.mockResolvedValue(undefined),
	saveTransaction: vi.fn<TestAsyncFunction>().mockResolvedValue("txn-id"),
	createId: vi.fn(() => "new-id"),
}));

vi.mock("@/repositories/financeRepository", () => ({
	default: {
		createRecurringRunRow: mocks.createRecurringRunRow,
		deleteRecurringRuleRow: mocks.deleteRecurringRuleRow,
		getDueRecurringRuleRows: mocks.getDueRecurringRuleRows,
		getRecurringRuleRow: mocks.getRecurringRuleRow,
		getRecurringRuleRows: mocks.getRecurringRuleRows,
		getRecurringRunRow: mocks.getRecurringRunRow,
		upsertRecurringRuleRow: mocks.upsertRecurringRuleRow,
	},
}));

vi.mock("@/services/transactionService", () => ({
	default: { saveTransaction: mocks.saveTransaction },
}));

vi.mock("@/utils/id", () => ({
	default: mocks.createId,
}));

import recurringService from "@/services/recurringService";

const database = {} as any;

const makeRule = (overrides: Partial<RecurringRule> = {}): RecurringRule => ({
	id: "rule-1",
	classification: "GENERAL",
	type: "DEBIT",
	amount: "500",
	toAmount: null,
	sourceId: "bank",
	destinationSourceId: null,
	categoryId: "food",
	investmentId: null,
	frequency: "WEEKLY",
	dueDay: 15,
	nextDue: new Date(2026, 5, 15, 9).getTime(),
	reason: "",
	createdAt: 1,
	updatedAt: 2,
	sourceName: "Bank",
	sourceCurrencyCode: "INR",
	destinationSourceName: null,
	destinationCurrencyCode: null,
	categoryName: "Food",
	investmentName: null,
	...overrides,
});

describe("recurringService", () => {
	beforeEach(() => {
		Object.values(mocks).forEach((mockFn) => mockFn.mockClear());
		mocks.getDueRecurringRuleRows.mockResolvedValue([]);
		mocks.getRecurringRuleRow.mockResolvedValue(null);
		mocks.getRecurringRuleRows.mockResolvedValue([]);
		mocks.getRecurringRunRow.mockResolvedValue(null);
		mocks.saveTransaction.mockResolvedValue("txn-id");
		mocks.createId.mockReturnValue("new-id");
	});

	it("lists, loads and deletes rules", async () => {
		const rules = [makeRule()];
		mocks.getRecurringRuleRows.mockResolvedValueOnce(rules);
		mocks.getRecurringRuleRow.mockResolvedValueOnce(rules[0]);
		expect(await recurringService.getRecurringRules(database)).toEqual(
			rules,
		);
		expect(
			await recurringService.getRecurringRule(database, "rule-1"),
		).toEqual(rules[0]);
		mocks.getRecurringRuleRow.mockResolvedValueOnce(null);
		expect(
			await recurringService.getRecurringRule(database, "missing"),
		).toBeNull();
		await recurringService.deleteRecurringRule(database, "rule-1");
		expect(mocks.deleteRecurringRuleRow).toHaveBeenCalledWith(
			database,
			"rule-1",
		);
	});

	it("validates a rule before saving", async () => {
		const base = {
			classification: "GENERAL",
			type: "DEBIT",
			amount: "100",
			sourceId: "bank",
			categoryId: "food",
			frequency: "WEEKLY",
			firstDue: 123,
		} as const;
		await expect(
			recurringService.saveRecurringRule(database, {
				...base,
				sourceId: "",
			}),
		).rejects.toMatchObject({ code: "SOURCE_REQUIRED" });
		await expect(
			recurringService.saveRecurringRule(database, {
				...base,
				categoryId: undefined,
			}),
		).rejects.toMatchObject({ code: "CATEGORY_REQUIRED" });
		await expect(
			recurringService.saveRecurringRule(database, {
				...base,
				classification: "INVESTMENT",
				categoryId: undefined,
				investmentId: undefined,
			}),
		).rejects.toMatchObject({ code: "INVESTMENT_REQUIRED" });
		await expect(
			recurringService.saveRecurringRule(database, {
				...base,
				type: "TRANSFER",
				categoryId: undefined,
				destinationSourceId: undefined,
			}),
		).rejects.toMatchObject({ code: "DESTINATION_REQUIRED" });
		await expect(
			recurringService.saveRecurringRule(database, {
				...base,
				type: "TRANSFER",
				categoryId: undefined,
				destinationSourceId: "bank",
			}),
		).rejects.toMatchObject({ code: "SAME_TRANSFER_SOURCE" });
		await expect(
			recurringService.saveRecurringRule(database, {
				...base,
				amount: "0",
			}),
		).rejects.toMatchObject({ code: "INVALID_AMOUNT" });
	});

	it("saves a rule with the due day anchored to the first date", async () => {
		const firstDue = new Date(2026, 0, 31, 9).getTime();
		const id = await recurringService.saveRecurringRule(database, {
			classification: "GENERAL",
			type: "DEBIT",
			amount: "100.5",
			sourceId: "bank",
			categoryId: "food",
			frequency: "MONTHLY",
			firstDue,
			reason: "  Rent  ",
		});
		expect(id).toBe("new-id");
		expect(mocks.upsertRecurringRuleRow).toHaveBeenCalledWith(database, {
			id: "new-id",
			classification: "GENERAL",
			type: "DEBIT",
			amount: "100.5",
			toAmount: null,
			sourceId: "bank",
			destinationSourceId: null,
			categoryId: "food",
			investmentId: null,
			frequency: "MONTHLY",
			dueDay: 31,
			nextDue: firstDue,
			reason: "Rent",
			createdAt: expect.any(Number),
			updatedAt: expect.any(Number),
		});
	});

	it("clears entity fields that do not belong to the rule kind", async () => {
		await recurringService.saveRecurringRule(database, {
			id: "rule-t",
			classification: "GENERAL",
			type: "TRANSFER",
			amount: "10",
			toAmount: "9.5",
			sourceId: "a",
			destinationSourceId: "b",
			categoryId: "ignored",
			investmentId: "ignored",
			frequency: "WEEKLY",
			firstDue: 50,
			reason: "",
		});
		expect(mocks.upsertRecurringRuleRow).toHaveBeenCalledWith(
			database,
			expect.objectContaining({
				type: "TRANSFER",
				toAmount: "9.5",
				categoryId: null,
				investmentId: null,
			}),
		);
	});

	it("saves an investment rule and a transfer without a to amount", async () => {
		await recurringService.saveRecurringRule(database, {
			classification: "INVESTMENT",
			type: "CREDIT",
			amount: "10",
			sourceId: "bank",
			investmentId: "fund",
			frequency: "MONTHLY",
			firstDue: 1,
		});
		expect(mocks.upsertRecurringRuleRow).toHaveBeenCalledWith(
			database,
			expect.objectContaining({
				classification: "INVESTMENT",
				investmentId: "fund",
				categoryId: null,
				destinationSourceId: null,
			}),
		);
		await recurringService.saveRecurringRule(database, {
			classification: "GENERAL",
			type: "TRANSFER",
			amount: "10",
			sourceId: "a",
			destinationSourceId: "b",
			frequency: "WEEKLY",
			firstDue: 2,
		});
		expect(mocks.upsertRecurringRuleRow).toHaveBeenLastCalledWith(
			database,
			expect.objectContaining({
				type: "TRANSFER",
				toAmount: null,
				destinationSourceId: "b",
			}),
		);
	});

	it("keeps createdAt on edit", async () => {
		mocks.getRecurringRuleRow.mockResolvedValueOnce(makeRule());
		await recurringService.saveRecurringRule(database, {
			id: "rule-1",
			classification: "GENERAL",
			type: "DEBIT",
			amount: "100",
			sourceId: "bank",
			categoryId: "food",
			frequency: "WEEKLY",
			firstDue: 999,
		});
		expect(mocks.upsertRecurringRuleRow).toHaveBeenCalledWith(
			database,
			expect.objectContaining({ id: "rule-1", createdAt: 1 }),
		);
	});

	it("creates a due weekly transaction backdated to its schedule", async () => {
		const nextDue = new Date(2026, 5, 15, 9).getTime();
		const now = new Date(2026, 5, 15, 12).getTime();
		mocks.getDueRecurringRuleRows.mockResolvedValueOnce([
			makeRule({ nextDue, reason: "Rent" }),
		]);
		const created = await recurringService.runDueRecurring(database, now);
		expect(created).toBe(1);
		expect(mocks.getDueRecurringRuleRows).toHaveBeenCalledWith(
			database,
			new Date(2026, 5, 16).getTime(),
		);
		expect(mocks.saveTransaction).toHaveBeenCalledWith(database, {
			classification: "GENERAL",
			type: "DEBIT",
			isApplicable: true,
			sourceId: "bank",
			destinationSourceId: undefined,
			categoryId: "food",
			investmentId: undefined,
			amount: "500",
			toAmount: undefined,
			reason: "Rent",
			transactionAt: nextDue,
		});
		expect(mocks.createRecurringRunRow).toHaveBeenCalledWith(database, {
			id: "new-id",
			recurringId: "rule-1",
			transactionId: "txn-id",
			scheduledAt: nextDue,
			createdAt: expect.any(Number),
			updatedAt: expect.any(Number),
		});
		expect(mocks.upsertRecurringRuleRow).toHaveBeenCalledWith(
			database,
			expect.objectContaining({
				nextDue: new Date(2026, 5, 22, 9).getTime(),
			}),
		);
	});

	it("uses the default reason when the rule has none", async () => {
		const nextDue = new Date(2026, 5, 15, 9).getTime();
		mocks.getDueRecurringRuleRows.mockResolvedValueOnce([
			makeRule({ nextDue }),
		]);
		await recurringService.runDueRecurring(
			database,
			new Date(2026, 5, 15, 12).getTime(),
		);
		expect(mocks.saveTransaction).toHaveBeenCalledWith(
			database,
			expect.objectContaining({
				reason: expect.stringContaining("Recurring trxn on"),
			}),
		);
	});

	it("catches up every missed weekly date", async () => {
		mocks.getDueRecurringRuleRows.mockResolvedValueOnce([
			makeRule({ nextDue: new Date(2026, 5, 1, 9).getTime() }),
		]);
		const created = await recurringService.runDueRecurring(
			database,
			new Date(2026, 5, 15, 12).getTime(),
		);
		expect(created).toBe(3);
		const scheduledAts = mocks.saveTransaction.mock.calls.map(
			(call) => (call[1] as { transactionAt: number }).transactionAt,
		);
		expect(scheduledAts).toEqual([
			new Date(2026, 5, 1, 9).getTime(),
			new Date(2026, 5, 8, 9).getTime(),
			new Date(2026, 5, 15, 9).getTime(),
		]);
	});

	it("clamps monthly runs to the month end and restores the anchor day", async () => {
		mocks.getDueRecurringRuleRows.mockResolvedValueOnce([
			makeRule({
				frequency: "MONTHLY",
				dueDay: 31,
				nextDue: new Date(2026, 0, 31, 9).getTime(),
			}),
		]);
		const created = await recurringService.runDueRecurring(
			database,
			new Date(2026, 2, 5, 12).getTime(),
		);
		expect(created).toBe(2);
		const scheduledAts = mocks.saveTransaction.mock.calls.map(
			(call) => (call[1] as { transactionAt: number }).transactionAt,
		);
		expect(scheduledAts).toEqual([
			new Date(2026, 0, 31, 9).getTime(),
			new Date(2026, 1, 28, 9).getTime(),
		]);
		expect(mocks.upsertRecurringRuleRow).toHaveBeenCalledWith(
			database,
			expect.objectContaining({
				nextDue: new Date(2026, 2, 31, 9).getTime(),
			}),
		);
	});

	it("skips scheduled dates that already ran", async () => {
		mocks.getDueRecurringRuleRows.mockResolvedValueOnce([
			makeRule({ nextDue: new Date(2026, 5, 8, 9).getTime() }),
		]);
		mocks.getRecurringRunRow.mockResolvedValue({ id: "run-1" });
		const created = await recurringService.runDueRecurring(
			database,
			new Date(2026, 5, 15, 12).getTime(),
		);
		expect(created).toBe(0);
		expect(mocks.saveTransaction).not.toHaveBeenCalled();
		expect(mocks.createRecurringRunRow).not.toHaveBeenCalled();
		expect(mocks.upsertRecurringRuleRow).toHaveBeenCalledWith(
			database,
			expect.objectContaining({
				nextDue: new Date(2026, 5, 22, 9).getTime(),
			}),
		);
	});

	it("keeps processing other rules when one run fails", async () => {
		const warn = vi
			.spyOn(console, "warn")
			.mockImplementation(() => undefined);
		mocks.getDueRecurringRuleRows.mockResolvedValueOnce([
			makeRule({
				id: "bad",
				nextDue: new Date(2026, 5, 8, 9).getTime(),
			}),
			makeRule({
				id: "good",
				nextDue: new Date(2026, 5, 15, 9).getTime(),
			}),
		]);
		mocks.saveTransaction
			.mockRejectedValueOnce(new Error("gone"))
			.mockResolvedValueOnce("txn-ok");
		const created = await recurringService.runDueRecurring(
			database,
			new Date(2026, 5, 15, 12).getTime(),
		);
		expect(created).toBe(1);
		expect(mocks.createRecurringRunRow).toHaveBeenCalledTimes(1);
		expect(warn).toHaveBeenCalled();
		warn.mockRestore();
	});

	it("does not write back a rule whose next due is already current", async () => {
		mocks.getDueRecurringRuleRows.mockResolvedValueOnce([
			makeRule({ nextDue: new Date(2026, 5, 16, 9).getTime() }),
		]);
		const created = await recurringService.runDueRecurring(
			database,
			new Date(2026, 5, 15, 12).getTime(),
		);
		expect(created).toBe(0);
		expect(mocks.upsertRecurringRuleRow).not.toHaveBeenCalled();
	});

	it("runs transfer and investment rules with their entity fields", async () => {
		mocks.getDueRecurringRuleRows.mockResolvedValueOnce([
			makeRule({
				id: "transfer",
				type: "TRANSFER",
				categoryId: null,
				categoryName: null,
				destinationSourceId: "wallet",
				toAmount: "499",
			}),
			makeRule({
				id: "invest",
				classification: "INVESTMENT",
				type: "DEBIT",
				categoryId: null,
				categoryName: null,
				investmentId: "fund",
				investmentName: "Fund",
			}),
		]);
		const created = await recurringService.runDueRecurring(
			database,
			new Date(2026, 5, 15, 12).getTime(),
		);
		expect(created).toBe(2);
		expect(mocks.saveTransaction.mock.calls[0]?.[1]).toEqual(
			expect.objectContaining({
				type: "TRANSFER",
				destinationSourceId: "wallet",
				toAmount: "499",
				categoryId: undefined,
				investmentId: undefined,
			}),
		);
		expect(mocks.saveTransaction.mock.calls[1]?.[1]).toEqual(
			expect.objectContaining({
				classification: "INVESTMENT",
				investmentId: "fund",
				destinationSourceId: undefined,
				categoryId: undefined,
				toAmount: undefined,
			}),
		);
	});

	it("maps each transaction kind label", () => {
		expect(
			recurringService.getRecurringKindLabel(
				makeRule({ classification: "GENERAL", type: "DEBIT" }),
			),
		).toBe("Expense");
		expect(
			recurringService.getRecurringKindLabel(
				makeRule({ classification: "GENERAL", type: "CREDIT" }),
			),
		).toBe("Income");
		expect(
			recurringService.getRecurringKindLabel(
				makeRule({ classification: "GENERAL", type: "TRANSFER" }),
			),
		).toBe("Transfer");
		expect(
			recurringService.getRecurringKindLabel(
				makeRule({ classification: "INVESTMENT", type: "DEBIT" }),
			),
		).toBe("Invest");
		expect(
			recurringService.getRecurringKindLabel(
				makeRule({ classification: "INVESTMENT", type: "CREDIT" }),
			),
		).toBe("Redeem");
	});
});
