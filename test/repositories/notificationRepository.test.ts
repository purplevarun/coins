import SCHEMA_SQL from "@/database/schema";
import notificationRepository from "@/repositories/notificationRepository";
import type NotificationInsert from "@/types/NotificationInsert";
import createTestDatabase from "@test/helpers/sqliteTestDatabase";
import type SqliteTestDatabase from "@test/types/SqliteTestDatabase";
import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
	countUnreadNotificationRows,
	deleteAllNotificationRows,
	deleteNotificationRow,
	deleteNotificationsBeforeRow,
	getAnomalyCandidateRows,
	getAnomalySampleRows,
	getBusiestSpendDayRow,
	getDebitTotalRow,
	getLargestExpenseRow,
	getMonthTransactionCountRow,
	getNotificationRows,
	getTopCategoryRow,
	insertNotificationRow,
	markAllNotificationsReadRow,
	markNotificationReadRow,
} = notificationRepository;

const insertNotification = (
	{ database }: SqliteTestDatabase,
	overrides: Partial<NotificationInsert> = {},
): Promise<void> =>
	insertNotificationRow(database, {
		body: "body",
		createdAt: 1_000,
		dedupeKey: `key-${randomUUID()}`,
		id: randomUUID(),
		kind: "insight",
		title: "title",
		...overrides,
	});

const seedSource = async (
	{ database }: SqliteTestDatabase,
	id: string,
	currency = "INR",
): Promise<void> => {
	await database.runAsync(
		"INSERT INTO sources (id, name, currency_code) VALUES (?, ?, ?);",
		id,
		id,
		currency,
	);
};

const seedCategory = async (
	{ database }: SqliteTestDatabase,
	id: string,
	name: string,
): Promise<void> => {
	await database.runAsync(
		"INSERT INTO categories (id, name, kind) VALUES (?, ?, 'EXPENSE');",
		id,
		name,
	);
};

const seedDebit = async (
	testDatabase: SqliteTestDatabase,
	options: {
		itemId?: string;
		categoryId?: string;
		sourceId?: string;
		amount: string;
		transactionAt?: number;
		createdAt?: number;
		reason?: string;
		isApplicable?: number;
	},
): Promise<void> => {
	const { database } = testDatabase;
	const transactionId = randomUUID();
	const itemId = options.itemId ?? randomUUID();
	await database.runAsync(
		`INSERT INTO transactions (id, classification, type, is_applicable, amount, reason, transaction_at)
		 VALUES (?, 'GENERAL', 'DEBIT', ?, ?, ?, ?);`,
		transactionId,
		options.isApplicable ?? 1,
		options.amount,
		options.reason ?? null,
		options.transactionAt ?? 0,
	);
	await database.runAsync(
		`INSERT INTO transaction_items
			(id, transaction_id, category_id, source_id, amount, position, created_at)
		 VALUES (?, ?, ?, ?, ?, 0, ?);`,
		itemId,
		transactionId,
		options.categoryId ?? null,
		options.sourceId ?? null,
		options.amount,
		options.createdAt ?? 0,
	);
};

describe("notificationRepository", () => {
	let testDatabase: SqliteTestDatabase;

	beforeEach(async () => {
		testDatabase = createTestDatabase();
		await testDatabase.database.execAsync(SCHEMA_SQL);
	});

	it("inserts a notification once per dedupe key", async () => {
		const id = randomUUID();
		await insertNotification(testDatabase, {
			body: "Export it.",
			createdAt: 5_000,
			dedupeKey: "backup:2026-11-28",
			id,
			kind: "backup",
			title: "Export now?",
		});
		await insertNotification(testDatabase, {
			body: "duplicate",
			createdAt: 6_000,
			dedupeKey: "backup:2026-11-28",
			id: randomUUID(),
			kind: "backup",
			title: "again",
		});
		const rows = await getNotificationRows(testDatabase.database, 50);
		expect(rows).toHaveLength(1);
		expect(rows[0]).toMatchObject({
			body: "Export it.",
			created_at: 5_000,
			dedupe_key: "backup:2026-11-28",
			id,
			kind: "backup",
			read_at: null,
			title: "Export now?",
		});
	});

	it("orders the feed newest first and applies the limit", async () => {
		for (const createdAt of [1_000, 3_000, 2_000])
			await insertNotification(testDatabase, { createdAt });
		const rows = await getNotificationRows(testDatabase.database, 2);
		expect(rows.map((row) => row.created_at)).toEqual([3_000, 2_000]);
	});

	it("counts and marks unread rows", async () => {
		await insertNotification(testDatabase, { id: "a" });
		await insertNotification(testDatabase, { id: "b" });
		expect(await countUnreadNotificationRows(testDatabase.database)).toBe(
			2,
		);
		await markNotificationReadRow(testDatabase.database, "a", 9_999);
		await markNotificationReadRow(testDatabase.database, "a", 8_888);
		expect(await countUnreadNotificationRows(testDatabase.database)).toBe(
			1,
		);
		expect(
			(await getNotificationRows(testDatabase.database, 50)).find(
				(row) => row.id === "a",
			)?.read_at,
		).toBe(9_999);
		await markAllNotificationsReadRow(testDatabase.database, 7_777);
		expect(await countUnreadNotificationRows(testDatabase.database)).toBe(
			0,
		);
	});

	it("counts zero when the count query returns no row", async () => {
		const database = {
			getFirstAsync: vi.fn().mockResolvedValue(null),
		} as any;
		expect(await countUnreadNotificationRows(database)).toBe(0);
	});

	it("deletes a single notification and clears all", async () => {
		await insertNotification(testDatabase, { id: "a" });
		await insertNotification(testDatabase, { id: "b" });
		await deleteNotificationRow(testDatabase.database, "a");
		expect(
			(await getNotificationRows(testDatabase.database, 50)).map(
				(row) => row.id,
			),
		).toEqual(["b"]);
		await deleteAllNotificationRows(testDatabase.database);
		expect(
			await getNotificationRows(testDatabase.database, 50),
		).toHaveLength(0);
	});

	it("deletes only notifications older than the cutoff", async () => {
		await insertNotification(testDatabase, { createdAt: 100 });
		await insertNotification(testDatabase, { createdAt: 200 });
		await deleteNotificationsBeforeRow(testDatabase.database, 150);
		expect(
			(await getNotificationRows(testDatabase.database, 50)).map(
				(row) => row.created_at,
			),
		).toEqual([200]);
	});

	it("finds recent debit candidates with category and currency", async () => {
		await seedSource(testDatabase, "s1");
		await seedSource(testDatabase, "s2", "USD");
		await seedCategory(testDatabase, "c1", "Food");
		await seedDebit(testDatabase, {
			itemId: "recent",
			categoryId: "c1",
			sourceId: "s1",
			amount: "900",
			createdAt: 500,
			reason: "Dinner",
		});
		await seedDebit(testDatabase, {
			itemId: "old",
			categoryId: "c1",
			sourceId: "s1",
			amount: "900",
			createdAt: 100,
		});
		await seedDebit(testDatabase, {
			itemId: "foreign",
			categoryId: "c1",
			sourceId: "s2",
			amount: "900",
			createdAt: 500,
		});
		await seedDebit(testDatabase, {
			itemId: "excluded",
			categoryId: "c1",
			sourceId: "s1",
			amount: "900",
			createdAt: 500,
			isApplicable: 0,
		});
		const candidates = await getAnomalyCandidateRows(
			testDatabase.database,
			400,
		);
		expect(candidates.map((candidate) => candidate.id).sort()).toEqual([
			"foreign",
			"recent",
		]);
		const recent = candidates.find(
			(candidate) => candidate.id === "recent",
		);
		expect(recent).toMatchObject({
			amount: "900",
			category_name: "Food",
			currency_code: "INR",
		});
	});

	it("samples same-category same-currency debit amounts", async () => {
		await seedSource(testDatabase, "s1");
		await seedSource(testDatabase, "s2", "USD");
		await seedCategory(testDatabase, "c1", "Food");
		await seedCategory(testDatabase, "c2", "Travel");
		for (const [index, amount] of ["100", "200", "300"].entries())
			await seedDebit(testDatabase, {
				itemId: `in-${index}`,
				categoryId: "c1",
				sourceId: "s1",
				amount,
				createdAt: 900 + index,
			});
		await seedDebit(testDatabase, {
			itemId: "other-category",
			categoryId: "c2",
			sourceId: "s1",
			amount: "400",
			createdAt: 905,
		});
		await seedDebit(testDatabase, {
			itemId: "other-currency",
			categoryId: "c1",
			sourceId: "s2",
			amount: "500",
			createdAt: 906,
		});
		await seedDebit(testDatabase, {
			itemId: "stale",
			categoryId: "c1",
			sourceId: "s1",
			amount: "600",
			createdAt: 100,
		});
		const samples = await getAnomalySampleRows(
			testDatabase.database,
			"c1",
			"INR",
			"in-1",
			800,
		);
		expect(samples.map((row) => row.amount).sort()).toEqual(["100", "300"]);
	});

	it("aggregates the top category, debit total and largest expense", async () => {
		await seedSource(testDatabase, "s1");
		await seedCategory(testDatabase, "c1", "Food");
		await seedCategory(testDatabase, "c2", "Travel");
		await seedDebit(testDatabase, {
			categoryId: "c1",
			sourceId: "s1",
			amount: "100",
			transactionAt: 50,
			reason: "Lunch",
		});
		await seedDebit(testDatabase, {
			categoryId: "c1",
			sourceId: "s1",
			amount: "250",
			transactionAt: 60,
		});
		await seedDebit(testDatabase, {
			categoryId: "c2",
			sourceId: "s1",
			amount: "500",
			transactionAt: 70,
			reason: "Flight",
		});
		await seedDebit(testDatabase, {
			categoryId: "c2",
			sourceId: "s1",
			amount: "999",
			transactionAt: 900,
		});
		await seedDebit(testDatabase, {
			categoryId: "c2",
			sourceId: "s1",
			amount: "888",
			transactionAt: 80,
			isApplicable: 0,
		});
		expect(
			await getTopCategoryRow(testDatabase.database, 0, 100),
		).toMatchObject({ name: "Travel", total: 500 });
		expect(
			await getDebitTotalRow(testDatabase.database, 0, 100),
		).toMatchObject({ total: 850 });
		expect(
			await getLargestExpenseRow(testDatabase.database, 0, 100),
		).toMatchObject({ amount: "500", name: "Travel", reason: "Flight" });
	});

	it("returns empty aggregates when nothing matches the window", async () => {
		expect(
			await getTopCategoryRow(testDatabase.database, 0, 100),
		).toBeNull();
		expect(
			await getDebitTotalRow(testDatabase.database, 0, 100),
		).toMatchObject({ total: null });
		expect(
			await getLargestExpenseRow(testDatabase.database, 0, 100),
		).toBeNull();
		expect(
			await getBusiestSpendDayRow(testDatabase.database, 0, 100),
		).toBeNull();
		expect(
			await getMonthTransactionCountRow(testDatabase.database, 0, 100),
		).toMatchObject({ count: 0 });
	});

	it("buckets the busiest spend day and counts month transactions", async () => {
		await seedSource(testDatabase, "s1");
		await seedCategory(testDatabase, "c1", "Food");
		const dayOne = new Date("2026-11-10T10:00:00").getTime();
		const dayTwo = new Date("2026-11-11T10:00:00").getTime();
		for (const amount of ["100", "150"])
			await seedDebit(testDatabase, {
				categoryId: "c1",
				sourceId: "s1",
				amount,
				transactionAt: dayOne,
			});
		await seedDebit(testDatabase, {
			categoryId: "c1",
			sourceId: "s1",
			amount: "400",
			transactionAt: dayTwo,
		});
		expect(
			await getBusiestSpendDayRow(
				testDatabase.database,
				dayOne - 1_000,
				dayTwo + 1_000,
			),
		).toMatchObject({ total: 400 });
		expect(
			await getMonthTransactionCountRow(
				testDatabase.database,
				dayOne - 1_000,
				dayTwo + 1_000,
			),
		).toMatchObject({ count: 3 });
	});
});
