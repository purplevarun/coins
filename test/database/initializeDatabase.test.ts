import type TestAsyncFunction from "@test/types/TestAsyncFunction";
import type { SQLiteDatabase } from "expo-sqlite";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { execAsync, closeAsync, openDatabaseAsync } = vi.hoisted(() => {
	const mockedExecAsync = vi
		.fn<TestAsyncFunction>()
		.mockResolvedValue(undefined);
	const mockedCloseAsync = vi
		.fn<TestAsyncFunction>()
		.mockResolvedValue(undefined);
	const mockedOpenDatabaseAsync = vi.fn(async () => ({
		execAsync: mockedExecAsync,
		closeAsync: mockedCloseAsync,
	}));
	return {
		execAsync: mockedExecAsync,
		closeAsync: mockedCloseAsync,
		openDatabaseAsync: mockedOpenDatabaseAsync,
	};
});

vi.mock("expo-sqlite", () => ({
	openDatabaseAsync,
}));

vi.mock("@/constants/appConstants", () => ({
	default: {
		DATABASE_NAME: "test.db",
	},
}));

vi.mock("@/database/migrations", () => ({
	migrateDatabase: (database: SQLiteDatabase): Promise<void> =>
		database.execAsync("FUTURE_MIGRATION_SQL"),
}));

vi.mock("@/database/schema", () => ({
	default: "SCHEMA_SQL",
}));

let initializeDatabase: typeof import("@/database/initializeDatabase").default;
let vacuumDatabase: typeof import("@/database/initializeDatabase").vacuumDatabase;

describe("initializeDatabase", () => {
	it.each([
		new Error("disk failure"),
		new Error("duplicate column name: platform_id"),
		new Error("no such column: kind"),
		"native failure",
	])("propagates migration errors: %s", async (error) => {
		execAsync.mockResolvedValueOnce(undefined).mockRejectedValueOnce(error);
		await expect(initializeDatabase()).rejects.toBe(error);
		expect(closeAsync).toHaveBeenCalledOnce();
	});

	beforeEach(async () => {
		vi.resetModules();
		({ default: initializeDatabase, vacuumDatabase } =
			await import("@/database/initializeDatabase"));
		vi.useFakeTimers();
		vi.setSystemTime(new Date(2026, 9, 19, 0, 5));
		execAsync.mockClear();
		closeAsync.mockClear();
		openDatabaseAsync.mockClear();
	});
	afterEach(() => vi.useRealTimers());

	it("opens the configured database and runs schema plus migrations", async () => {
		const database = await initializeDatabase();

		expect(openDatabaseAsync).toHaveBeenCalledWith("test.db", {
			useNewConnection: true,
		});
		expect(execAsync).toHaveBeenNthCalledWith(1, "SCHEMA_SQL");
		expect(execAsync).toHaveBeenNthCalledWith(2, "FUTURE_MIGRATION_SQL");
		expect(execAsync).toHaveBeenCalledTimes(2);
		expect(closeAsync).not.toHaveBeenCalled();
		expect(database).toMatchObject({ execAsync });
	});

	it("closes the database and propagates migration failures", async () => {
		execAsync.mockRejectedValueOnce(new Error("upgrade failed"));
		await expect(initializeDatabase()).rejects.toThrow("upgrade failed");
		expect(closeAsync).toHaveBeenCalledOnce();
	});

	it("reuses the open connection when the app mounts again in the same process", async () => {
		const first = await initializeDatabase();
		const second = await initializeDatabase();

		expect(second).toBe(first);
		expect(openDatabaseAsync).toHaveBeenCalledOnce();
		expect(execAsync).toHaveBeenCalledTimes(3);
	});

	it("shares one initialization between overlapping mounts", async () => {
		const [first, second] = await Promise.all([
			initializeDatabase(),
			initializeDatabase(),
		]);

		expect(second).toBe(first);
		expect(openDatabaseAsync).toHaveBeenCalledOnce();
		expect(execAsync).toHaveBeenCalledTimes(3);
	});

	it("reopens when the cached connection was released", async () => {
		const first = await initializeDatabase();
		execAsync.mockRejectedValueOnce(
			new Error("Cannot use shared object that was already released"),
		);

		const second = await initializeDatabase();

		expect(second).not.toBe(first);
		expect(openDatabaseAsync).toHaveBeenCalledTimes(2);
	});

	it("opens a fresh connection after a failed initialization", async () => {
		execAsync.mockRejectedValueOnce(new Error("database is locked"));
		await expect(initializeDatabase()).rejects.toThrow(
			"database is locked",
		);

		const database = await initializeDatabase();

		expect(database).toMatchObject({ execAsync });
		expect(openDatabaseAsync).toHaveBeenCalledTimes(2);
		expect(closeAsync).toHaveBeenCalledOnce();
	});

	it("fails overlapping mounts together, then reopens", async () => {
		execAsync.mockRejectedValueOnce(new Error("database is locked"));
		const results = await Promise.allSettled([
			initializeDatabase(),
			initializeDatabase(),
		]);

		expect(results.map((result) => result.status)).toEqual([
			"rejected",
			"fulfilled",
		]);
		expect(openDatabaseAsync).toHaveBeenCalledTimes(2);
		expect(closeAsync).toHaveBeenCalledOnce();
	});

	it("retries after the database cannot be opened at all", async () => {
		openDatabaseAsync.mockRejectedValueOnce(new Error("disk unavailable"));
		await expect(initializeDatabase()).rejects.toThrow("disk unavailable");
		expect(closeAsync).not.toHaveBeenCalled();

		await initializeDatabase();
		expect(openDatabaseAsync).toHaveBeenCalledTimes(2);
		expect(execAsync).toHaveBeenCalledTimes(2);
	});

	it("compacts on every run", async () => {
		const database =
			(await openDatabaseAsync()) as unknown as SQLiteDatabase;
		await vacuumDatabase(database);
		await vacuumDatabase(database);
		expect(
			execAsync.mock.calls.filter(([sql]) => sql === "VACUUM;"),
		).toHaveLength(2);
	});

	it("propagates compaction failures and retries on the next run", async () => {
		const database =
			(await openDatabaseAsync()) as unknown as SQLiteDatabase;
		execAsync.mockRejectedValueOnce(new Error("vacuum failed"));
		await expect(vacuumDatabase(database)).rejects.toThrow("vacuum failed");
		await vacuumDatabase(database);
		expect(execAsync).toHaveBeenLastCalledWith("VACUUM;");
	});

	it("prevents overlapping compactions on the same connection", async () => {
		const database =
			(await openDatabaseAsync()) as unknown as SQLiteDatabase;
		await Promise.all([vacuumDatabase(database), vacuumDatabase(database)]);
		expect(execAsync).toHaveBeenCalledExactlyOnceWith("VACUUM;");
	});
});
