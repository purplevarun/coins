import SCHEMA_MIGRATIONS, { migrateDatabase } from "@/database/migrations";
import SCHEMA_SQL from "@/database/schema";
import createTestDatabase from "@test/helpers/sqliteTestDatabase";
import { describe, expect, it } from "vitest";

const getSchemaObjects = (
	sqlite: ReturnType<typeof createTestDatabase>["sqlite"],
): unknown[] =>
	sqlite
		.prepare("SELECT type, name, sql FROM sqlite_master ORDER BY name;")
		.all();

describe("migration baseline", () => {
	it("has no pending migrations and leaves a fresh schema unchanged", async () => {
		const { database, sqlite } = createTestDatabase();
		await database.execAsync(SCHEMA_SQL);
		const schemaObjects = getSchemaObjects(sqlite);
		expect(SCHEMA_MIGRATIONS).toEqual([]);
		await migrateDatabase(database);
		expect(getSchemaObjects(sqlite)).toEqual(schemaObjects);
	});

	it("runs the given migrations in order", async () => {
		const { database, sqlite } = createTestDatabase();
		await migrateDatabase(database, [
			"CREATE TABLE future_table (id TEXT);",
			"CREATE INDEX idx_future_table_id ON future_table(id);",
		]);
		expect(
			getSchemaObjects(sqlite).map(
				(row) => (row as { name: string }).name,
			),
		).toEqual(["future_table", "idx_future_table_id"]);
	});
});
