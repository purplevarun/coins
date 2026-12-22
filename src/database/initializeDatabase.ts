import appConstants from "@/constants/appConstants";

import { migrateDatabase } from "@/database/migrations";
import SCHEMA_SQL from "@/database/schema";
import { openDatabaseAsync, type SQLiteDatabase } from "expo-sqlite";

const { DATABASE_NAME } = appConstants;
const databasesBeingVacuumed = new WeakSet<SQLiteDatabase>();
let initializedDatabase: Promise<SQLiteDatabase> | null = null;

const vacuumDatabase = async (database: SQLiteDatabase): Promise<void> => {
	if (databasesBeingVacuumed.has(database)) return;
	databasesBeingVacuumed.add(database);
	try {
		await database.execAsync("VACUUM;");
	} finally {
		databasesBeingVacuumed.delete(database);
	}
};

const openInitializedDatabase = async (): Promise<SQLiteDatabase> => {
	const database = await openDatabaseAsync(DATABASE_NAME, {
		useNewConnection: true,
	});
	try {
		await database.execAsync(SCHEMA_SQL);
		await migrateDatabase(database);
		return database;
	} catch (error) {
		await database.closeAsync();
		throw error;
	}
};

const initializeDatabase = async (): Promise<SQLiteDatabase> => {
	if (initializedDatabase) {
		try {
			const database = await initializedDatabase;
			await database.execAsync("SELECT 1;");
			return database;
		} catch {
			initializedDatabase = null;
		}
	}
	initializedDatabase = openInitializedDatabase().catch((error: unknown) => {
		initializedDatabase = null;
		throw error;
	});
	return initializedDatabase;
};

export { vacuumDatabase };
export default initializeDatabase;
