import appConstants from "@/constants/appConstants";

import { migrateDatabase } from "@/database/migrations";
import SCHEMA_SQL from "@/database/schema";
import { openDatabaseAsync, type SQLiteDatabase } from "expo-sqlite";

const { DATABASE_NAME } = appConstants;
const databasesBeingVacuumed = new WeakSet<SQLiteDatabase>();

const vacuumDatabase = async (database: SQLiteDatabase): Promise<void> => {
	if (databasesBeingVacuumed.has(database)) return;
	databasesBeingVacuumed.add(database);
	try {
		await database.execAsync("VACUUM;");
	} finally {
		databasesBeingVacuumed.delete(database);
	}
};

const initializeDatabase = async (): Promise<SQLiteDatabase> => {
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

export { vacuumDatabase };
export default initializeDatabase;
