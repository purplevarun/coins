import SCHEMA_SQL from "@/database/schema";
import notificationService from "@/services/notificationService";
import settingsService from "@/services/settingsService";
import createTestDatabase from "@test/helpers/sqliteTestDatabase";
import type SqliteTestDatabase from "@test/types/SqliteTestDatabase";
import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/utils/id", () => ({ default: () => randomUUID() }));

const {
	clearAllNotifications,
	clearNotification,
	generateNotifications,
	getNotifications,
	getUnreadCount,
	markAllRead,
	markRead,
} = notificationService;

const DAY = 86_400_000;

const seedSource = (
	{ database }: SqliteTestDatabase,
	id: string,
	currency = "INR",
): Promise<unknown> =>
	database.runAsync(
		"INSERT INTO sources (id, name, currency_code) VALUES (?, ?, ?);",
		id,
		id,
		currency,
	);

const seedCategory = (
	{ database }: SqliteTestDatabase,
	id: string,
	name: string,
): Promise<unknown> =>
	database.runAsync(
		"INSERT INTO categories (id, name, kind) VALUES (?, ?, 'EXPENSE');",
		id,
		name,
	);

const seedDebit = async (
	testDatabase: SqliteTestDatabase,
	options: {
		categoryId?: string;
		sourceId?: string;
		amount: string;
		transactionAt: number;
		createdAt?: number;
		reason?: string;
	},
): Promise<void> => {
	const { database } = testDatabase;
	const transactionId = randomUUID();
	await database.runAsync(
		`INSERT INTO transactions (id, classification, type, is_applicable, amount, reason, transaction_at)
		 VALUES (?, 'GENERAL', 'DEBIT', 1, ?, ?, ?);`,
		transactionId,
		options.amount,
		options.reason ?? null,
		options.transactionAt,
	);
	await database.runAsync(
		`INSERT INTO transaction_items
			(id, transaction_id, category_id, source_id, amount, position, created_at)
		 VALUES (?, ?, ?, ?, ?, 0, ?);`,
		randomUUID(),
		transactionId,
		options.categoryId ?? null,
		options.sourceId ?? null,
		options.amount,
		options.createdAt ?? options.transactionAt,
	);
};

const seedBudget = (
	{ database }: SqliteTestDatabase,
	categoryId: string,
	amount: string,
	period = "MONTHLY",
): Promise<unknown> =>
	database.runAsync(
		"INSERT INTO budgets (id, category_id, amount, period) VALUES (?, ?, ?, ?);",
		randomUUID(),
		categoryId,
		amount,
		period,
	);

const kinds = async (
	testDatabase: SqliteTestDatabase,
): Promise<(readonly string[])[]> =>
	(await getNotifications(testDatabase.database)).map((row) => [
		row.kind,
		row.title,
		row.body,
	]);

describe("notificationService", () => {
	let testDatabase: SqliteTestDatabase;

	beforeEach(async () => {
		testDatabase = createTestDatabase();
		await testDatabase.database.execAsync(SCHEMA_SQL);
		vi.useFakeTimers();
		// Saturday 2026-11-28 12:00 IST = 06:30 UTC.
		vi.setSystemTime(new Date("2026-11-28T06:30:00.000Z"));
	});

	afterEach(() => vi.useRealTimers());

	describe("backup nudge", () => {
		it("reminds once when the Saturday window passes with no export", async () => {
			await generateNotifications(testDatabase.database);
			await generateNotifications(testDatabase.database);
			expect(await kinds(testDatabase)).toEqual([
				["backup", "Export now?", expect.stringContaining("Saturday")],
			]);
		});

		it.each([
			["Friday before the weekend", "2026-11-27T12:00:00.000Z"],
			["Saturday before 10:00 IST", "2026-11-28T03:00:00.000Z"],
			["Sunday (window passed)", "2026-11-29T12:00:00.000Z"],
		])("does not remind on %s", async (_label, iso) => {
			vi.setSystemTime(new Date(iso));
			await generateNotifications(testDatabase.database);
			expect(await kinds(testDatabase)).toEqual([]);
		});

		it("reminds when the last export predates this Saturday", async () => {
			await settingsService.updateLastBackupAt(
				testDatabase.database,
				new Date("2026-11-20T10:00:00.000Z").getTime(),
			);
			await generateNotifications(testDatabase.database);
			expect(await kinds(testDatabase)).toHaveLength(1);
		});

		it("does not remind after an export on the same Saturday", async () => {
			await settingsService.updateLastBackupAt(
				testDatabase.database,
				new Date("2026-11-28T05:30:00.000Z").getTime(), // 11:00 IST
			);
			await generateNotifications(testDatabase.database);
			expect(await kinds(testDatabase)).toEqual([]);
		});
	});

	describe("anomaly alerts", () => {
		const seedNormalWeek = async (): Promise<void> => {
			await seedSource(testDatabase, "s1");
			await seedCategory(testDatabase, "c1", "Food");
			const base = new Date("2026-11-25T12:00:00.000Z").getTime();
			for (const amount of ["100", "110", "120", "130"])
				await seedDebit(testDatabase, {
					categoryId: "c1",
					sourceId: "s1",
					amount,
					transactionAt: base - 10 * DAY,
					createdAt: base - 10 * DAY,
				});
		};

		it("flags a debit far above the category median", async () => {
			await seedNormalWeek();
			const recent = new Date("2026-11-27T12:00:00.000Z").getTime();
			await seedDebit(testDatabase, {
				categoryId: "c1",
				sourceId: "s1",
				amount: "900",
				transactionAt: recent,
				createdAt: recent,
				reason: "Feast",
			});
			await generateNotifications(testDatabase.database);
			await generateNotifications(testDatabase.database);
			const rows = await getNotifications(testDatabase.database);
			const anomaly = rows.find((row) => row.kind === "anomaly");
			expect(anomaly).toMatchObject({
				title: "Unusually large expense",
			});
			expect(anomaly?.body).toContain("Food");
			expect(anomaly?.body).toContain("₹900.00");
			expect(rows.filter((row) => row.kind === "anomaly")).toHaveLength(
				1,
			);
		});

		it("ignores candidates without enough samples", async () => {
			await seedSource(testDatabase, "s1");
			await seedCategory(testDatabase, "c1", "Food");
			const recent = new Date("2026-11-27T12:00:00.000Z").getTime();
			for (const amount of ["100", "110"])
				await seedDebit(testDatabase, {
					categoryId: "c1",
					sourceId: "s1",
					amount,
					transactionAt: recent - 5 * DAY,
					createdAt: recent - 5 * DAY,
				});
			await seedDebit(testDatabase, {
				categoryId: "c1",
				sourceId: "s1",
				amount: "900",
				transactionAt: recent,
				createdAt: recent,
			});
			await generateNotifications(testDatabase.database);
			expect(await kinds(testDatabase)).not.toContainEqual([
				"anomaly",
				expect.anything(),
				expect.anything(),
			]);
		});

		it("ignores candidates within the multiplier or under the floor", async () => {
			await seedSource(testDatabase, "s1");
			await seedCategory(testDatabase, "c1", "Food");
			const recent = new Date("2026-11-27T12:00:00.000Z").getTime();
			for (const amount of ["100", "110", "120", "130"])
				await seedDebit(testDatabase, {
					categoryId: "c1",
					sourceId: "s1",
					amount,
					transactionAt: recent - 5 * DAY,
					createdAt: recent - 5 * DAY,
				});
			// 300 = 2.6x median 115 — inside the multiplier.
			await seedDebit(testDatabase, {
				categoryId: "c1",
				sourceId: "s1",
				amount: "300",
				transactionAt: recent,
				createdAt: recent,
			});
			// 400 > 3x its own small median but below the floor.
			await seedCategory(testDatabase, "c9", "Misc");
			for (const amount of ["10", "11", "12", "13"])
				await seedDebit(testDatabase, {
					categoryId: "c9",
					sourceId: "s1",
					amount,
					transactionAt: recent - 5 * DAY,
					createdAt: recent - 5 * DAY,
				});
			await seedDebit(testDatabase, {
				categoryId: "c9",
				sourceId: "s1",
				amount: "400",
				transactionAt: recent,
				createdAt: recent,
			});
			await generateNotifications(testDatabase.database);
			expect(
				(await getNotifications(testDatabase.database)).filter(
					(row) => row.kind === "anomaly",
				),
			).toHaveLength(0);
		});

		it("skips candidates whose median amount is zero", async () => {
			await seedSource(testDatabase, "s1");
			await seedCategory(testDatabase, "c1", "Food");
			const recent = new Date("2026-11-27T12:00:00.000Z").getTime();
			for (let index = 0; index < 4; index += 1)
				await seedDebit(testDatabase, {
					categoryId: "c1",
					sourceId: "s1",
					amount: "0",
					transactionAt: recent - 5 * DAY,
					createdAt: recent - 5 * DAY,
				});
			await seedDebit(testDatabase, {
				categoryId: "c1",
				sourceId: "s1",
				amount: "900",
				transactionAt: recent,
				createdAt: recent,
			});
			await generateNotifications(testDatabase.database);
			expect(
				(await getNotifications(testDatabase.database)).filter(
					(row) => row.kind === "anomaly",
				),
			).toHaveLength(0);
		});
	});

	describe("insights", () => {
		const seedMonthActivity = async (): Promise<void> => {
			await seedSource(testDatabase, "s1");
			await seedCategory(testDatabase, "c1", "Food");
			await seedCategory(testDatabase, "c2", "Travel");
			const thisMonth = new Date("2026-11-10T12:00:00.000Z").getTime();
			const lastMonth = new Date("2026-10-10T12:00:00.000Z").getTime();
			await seedDebit(testDatabase, {
				categoryId: "c1",
				sourceId: "s1",
				amount: "300",
				transactionAt: thisMonth,
			});
			await seedDebit(testDatabase, {
				categoryId: "c2",
				sourceId: "s1",
				amount: "700",
				transactionAt: thisMonth + DAY,
				reason: "Flight",
			});
			await seedDebit(testDatabase, {
				categoryId: "c1",
				sourceId: "s1",
				amount: "400",
				transactionAt: lastMonth,
			});
		};

		const generateForDays = async (days: number): Promise<void> => {
			const start = new Date("2026-11-25T06:30:00.000Z").getTime();
			for (let day = 0; day < days; day += 1) {
				await generateNotifications(
					testDatabase.database,
					new Date(start + day * DAY),
				);
			}
		};

		const insightBodies = async (): Promise<readonly string[]> =>
			(await getNotifications(testDatabase.database))
				.filter(
					(row) => row.kind === "insight" || row.kind === "budget",
				)
				.map((row) => row.body);

		it("rotates one fresh insight per day across all known facts", async () => {
			await seedMonthActivity();
			await generateForDays(5);
			const bodies = await insightBodies();
			expect(bodies).toHaveLength(5);
			expect(
				bodies.some(
					(body) => body.includes("Travel") && body.includes("%"),
				),
			).toBe(true);
			expect(
				bodies.some(
					(body) => body.includes("150%") && body.includes("more"),
				),
			).toBe(true);
			expect(
				bodies.some(
					(body) =>
						body.includes("₹700.00") &&
						body.includes("Travel") &&
						body.includes("Flight"),
				),
			).toBe(true);
			expect(
				bodies.some((body) => body.includes("biggest spending day")),
			).toBe(true);
			expect(
				bodies.some((body) => body.includes("logged 2 transactions")),
			).toBe(true);
		});

		it("gives each fact its own title and kind", async () => {
			await seedMonthActivity();
			await seedBudget(testDatabase, "c2", "800"); // Travel 700/800 = 87%
			await generateForDays(6);
			const feed = (await getNotifications(testDatabase.database)).filter(
				(row) => row.kind === "insight" || row.kind === "budget",
			);
			expect(feed).toHaveLength(6);
			expect(new Set(feed.map((row) => row.title)).size).toBe(6);
			expect(feed.find((row) => row.kind === "budget")?.title).toBe(
				"Budget watch",
			);
		});

		it("dedupes within a day so rerunning adds nothing", async () => {
			await seedMonthActivity();
			const start = new Date("2026-11-28T06:30:00.000Z");
			await generateNotifications(testDatabase.database, start);
			await generateNotifications(testDatabase.database, start);
			expect(await insightBodies()).toHaveLength(1);
			await generateNotifications(
				testDatabase.database,
				new Date(start.getTime() + DAY),
			);
			expect(await insightBodies()).toHaveLength(2);
		});

		it("reports a smaller spend than last month", async () => {
			await seedSource(testDatabase, "s1");
			await seedCategory(testDatabase, "c1", "Food");
			await seedDebit(testDatabase, {
				categoryId: "c1",
				sourceId: "s1",
				amount: "100",
				transactionAt: new Date("2026-11-10T12:00:00.000Z").getTime(),
			});
			await seedDebit(testDatabase, {
				categoryId: "c1",
				sourceId: "s1",
				amount: "400",
				transactionAt: new Date("2026-10-10T12:00:00.000Z").getTime(),
				reason: "", // empty reason exercises the no-reason branch
			});
			await generateForDays(5);
			const bodies = await insightBodies();
			expect(
				bodies.some(
					(body) => body.includes("75%") && body.includes("less"),
				),
			).toBe(true);
			expect(
				bodies.some(
					(body) =>
						body.includes("biggest expense") && !body.includes("("),
				),
			).toBe(true);
		});

		it("omits the reason when it only repeats the category name", async () => {
			await seedSource(testDatabase, "s1");
			await seedCategory(testDatabase, "c1", "Food");
			await seedDebit(testDatabase, {
				categoryId: "c1",
				sourceId: "s1",
				amount: "100",
				reason: "Food",
				transactionAt: new Date("2026-11-10T12:00:00.000Z").getTime(),
			});
			await generateForDays(4);
			const largest = (await insightBodies()).find((body) =>
				body.includes("biggest expense"),
			);
			expect(largest).toContain("on Food.");
			expect(largest).not.toContain("(");
		});

		it("skips insights entirely for a month with no activity", async () => {
			await generateNotifications(testDatabase.database);
			expect(
				(await getNotifications(testDatabase.database)).filter(
					(row) => row.kind === "insight",
				),
			).toHaveLength(0);
		});

		it("warns only when a monthly budget is nearly used", async () => {
			await seedSource(testDatabase, "s1");
			await seedCategory(testDatabase, "c1", "Food");
			await seedCategory(testDatabase, "c2", "Travel");
			await seedCategory(testDatabase, "c3", "Rent");
			const thisMonth = new Date("2026-11-10T12:00:00.000Z").getTime();
			await seedDebit(testDatabase, {
				categoryId: "c1",
				sourceId: "s1",
				amount: "850",
				transactionAt: thisMonth,
			});
			await seedDebit(testDatabase, {
				categoryId: "c3",
				sourceId: "s1",
				amount: "500",
				transactionAt: thisMonth,
			});
			await seedCategory(testDatabase, "c4", "Gifts");
			await seedBudget(testDatabase, "c1", "1000"); // 85% -> warn
			await seedBudget(testDatabase, "c3", "1000"); // 50% -> skip
			await seedBudget(testDatabase, "c2", "1000", "YEARLY"); // skip
			await seedBudget(testDatabase, "c4", "1000"); // no spend -> 0%
			await generateForDays(5);
			const budgets = (await insightBodies()).filter((body) =>
				body.includes("budget"),
			);
			expect(budgets).toHaveLength(1);
			expect(budgets[0]).toContain("Food");
			expect(budgets[0]).toContain("85%");
		});
	});

	describe("feed and read state", () => {
		it("prunes notifications older than ninety days", async () => {
			const { database } = testDatabase;
			await database.runAsync(
				`INSERT INTO notifications (id, kind, dedupe_key, title, body, created_at)
				 VALUES ('old', 'insight', 'k1', 't', 'b', ?);`,
				Date.now() - 91 * DAY,
			);
			await generateNotifications(database);
			expect(
				(await getNotifications(database)).find(
					(row) => row.id === "old",
				),
			).toBeUndefined();
		});

		it("clears one and all notifications", async () => {
			const { database } = testDatabase;
			await generateNotifications(database);
			const [first] = await getNotifications(database);
			expect(first).toBeDefined();
			await clearNotification(database, first?.id ?? "");
			const remaining = await getNotifications(database);
			expect(
				remaining.find((row) => row.id === first?.id),
			).toBeUndefined();
			await generateNotifications(database);
			await clearAllNotifications(database);
			expect(await getNotifications(database)).toHaveLength(0);
		});

		it("marks one and all notifications read", async () => {
			const { database } = testDatabase;
			await generateNotifications(database);
			const [first] = await getNotifications(database);
			expect(first).toBeDefined();
			await markRead(database, first?.id ?? "");
			expect(await getUnreadCount(database)).toBe(0);
			await generateNotifications(database);
			await markAllRead(database);
			expect(await getUnreadCount(database)).toBe(0);
		});
	});
});
