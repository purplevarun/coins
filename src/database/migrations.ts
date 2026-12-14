import type { SQLiteDatabase } from "expo-sqlite";

const SCHEMA_MIGRATIONS: readonly string[] = [];

const migrateDatabase = async (
	database: SQLiteDatabase,
	migrations: readonly string[] = SCHEMA_MIGRATIONS,
): Promise<void> => {
	for (const migration of migrations) {
		await database.execAsync(migration);
	}
};

export { migrateDatabase };
export default SCHEMA_MIGRATIONS;
