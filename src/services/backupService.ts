import * as DocumentPicker from "expo-document-picker";

import appConstants from "@/constants/appConstants";
import { migrateDatabase } from "@/database/migrations";
import SCHEMA_SQL from "@/database/schema";
import AppError from "@/errors/AppError";
import type DatabaseCountRow from "@/types/DatabaseCountRow";
import type DatabaseIntegrityResult from "@/types/DatabaseIntegrityResult";
import type SqliteTableRow from "@/types/SqliteTableRow";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { openDatabaseAsync, type SQLiteDatabase } from "expo-sqlite";
import { unzipSync, zipSync } from "fflate";

const {
	APP_NAME,
	BACKUP_EXTENSION,
	BACKUP_MIME_TYPE,
	DATABASE_NAME,
	LEGACY_BACKUP_EXTENSIONS,
} = appConstants;
const ACCEPTED_BACKUP_EXTENSIONS = [
	BACKUP_EXTENSION,
	...LEGACY_BACKUP_EXTENSIONS,
];
const ZIP_MAGIC = new Uint8Array([0x50, 0x4b, 0x03, 0x04]); // "PK\x03\x04"

const isZipArchive = (data: Uint8Array): boolean =>
	data.length >= ZIP_MAGIC.length &&
	ZIP_MAGIC.every((byte, index) => data[index] === byte);

const extractDatabase = (data: Uint8Array): Uint8Array => {
	if (!isZipArchive(data)) return data;
	try {
		const entries = unzipSync(data);
		return (
			entries[DATABASE_NAME] ?? (Object.values(entries)[0] as Uint8Array)
		);
	} catch {
		throw new AppError(
			"INVALID_BACKUP_DATABASE",
			"This backup archive is empty or corrupt.",
		);
	}
};

const createBackupFileName = (): string => {
	const date = new Date().toISOString().slice(0, 10);
	return `${APP_NAME.toLowerCase()}-${date}${BACKUP_EXTENSION}`;
};

const exportBackup = async (database: SQLiteDatabase): Promise<void> => {
	const integrity = await database.getFirstAsync<DatabaseIntegrityResult>(
		"SELECT integrity_check AS integrity FROM pragma_integrity_check;",
	);
	if (integrity?.integrity !== "ok") {
		throw new AppError(
			"DATABASE_INTEGRITY_FAILED",
			"Database integrity check failed. Backup was not created.",
		);
	}
	const output = new File(Paths.cache, createBackupFileName());
	output.create({ overwrite: true, intermediates: true });
	const plaintext = await database.serializeAsync();
	output.write(zipSync({ [DATABASE_NAME]: plaintext }, { level: 9 }));
	if (!(await Sharing.isAvailableAsync())) {
		throw new AppError(
			"SHARING_UNAVAILABLE",
			"Backup sharing is unavailable on this device.",
		);
	}
	await Sharing.shareAsync(output.uri, {
		mimeType: BACKUP_MIME_TYPE,
		dialogTitle: "Export Purplecoins backup",
	});
};

const TEMP_RESTORE_DB_NAME = "restore-temp.db";
const MISSING_COLUMNS_MESSAGE =
	"The backup is missing required database columns.";

const restoreBackup = async (database: SQLiteDatabase): Promise<boolean> => {
	const result = await DocumentPicker.getDocumentAsync({
		type: "*/*",
		copyToCacheDirectory: true,
		multiple: false,
	});
	if (result.canceled) {
		return false;
	}
	const asset = result.assets[0];
	if (!asset) {
		throw new AppError("BACKUP_NOT_SELECTED", "No backup was selected.");
	}
	const assetName = asset.name.toLowerCase();
	if (
		!ACCEPTED_BACKUP_EXTENSIONS.some((extension) =>
			assetName.endsWith(extension),
		)
	) {
		throw new AppError(
			"INVALID_BACKUP_EXTENSION",
			`Select a ${ACCEPTED_BACKUP_EXTENSIONS.join(" or ")} file.`,
		);
	}

	const pickedFile = new File(asset.uri);
	const tempFile = new File(
		new File(Paths.document, "SQLite"),
		TEMP_RESTORE_DB_NAME,
	);
	if (tempFile.exists) tempFile.delete();
	let tempDatabase: SQLiteDatabase | undefined;
	try {
		tempFile.create({ overwrite: true });
		const pickedBytes = await pickedFile.bytes();
		tempFile.write(extractDatabase(pickedBytes));
		tempDatabase = await openDatabaseAsync(TEMP_RESTORE_DB_NAME);
		const tables = await tempDatabase.getFirstAsync<DatabaseCountRow>(
			`SELECT COUNT(*) AS count FROM sqlite_master WHERE type = 'table'
			 AND name IN ('transactions', 'sources', 'categories', 'transaction_items');`,
		);
		if (tables?.count !== 4) {
			throw new AppError(
				"INVALID_BACKUP_DATABASE",
				"This file is not a Purplecoins database.",
			);
		}
		try {
			await tempDatabase.execAsync(SCHEMA_SQL);
		} catch {
			throw new AppError(
				"INVALID_BACKUP_DATABASE",
				MISSING_COLUMNS_MESSAGE,
			);
		}
		await migrateDatabase(tempDatabase);
		const tempTables = await tempDatabase.getAllAsync<SqliteTableRow>(
			`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%';`,
		);
		const mainTables = new Set(
			(
				await database.getAllAsync<SqliteTableRow>(
					`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%';`,
				)
			).map((row) => row.name),
		);
		const tempPath = tempFile.uri
			.replace(/^file:\/\//, "")
			.replace(/'/g, "''");
		await database.execAsync(
			`ATTACH DATABASE '${tempPath}' AS restore_source;`,
		);
		try {
			await database.withTransactionAsync(async () => {
				for (const { name } of tempTables) {
					if (!mainTables.has(name)) continue;
					const escaped = name
						.replace(/"/g, '""')
						.replace(/'/g, "''");
					const mainColumns = new Set(
						(
							await database.getAllAsync<SqliteTableRow>(
								`SELECT name FROM pragma_table_info('${escaped}', 'main');`,
							)
						).map((column) => column.name),
					);
					const sharedColumns = (
						await database.getAllAsync<SqliteTableRow>(
							`SELECT name FROM pragma_table_info('${escaped}', 'restore_source');`,
						)
					)
						.map((column) => column.name)
						.filter((column) => mainColumns.has(column));
					if (sharedColumns.length !== mainColumns.size) {
						throw new AppError(
							"INVALID_BACKUP_DATABASE",
							MISSING_COLUMNS_MESSAGE,
						);
					}
					const quotedTable = `"${escaped}"`;
					const columnList = sharedColumns
						.map((column) => `"${column.replace(/"/g, '""')}"`)
						.join(", ");
					await database.execAsync(
						`DELETE FROM main.${quotedTable}; INSERT INTO main.${quotedTable} (${columnList}) SELECT ${columnList} FROM restore_source.${quotedTable};`,
					);
				}
			});
		} finally {
			await database.execAsync("DETACH DATABASE restore_source;");
		}

		await database.execAsync("PRAGMA wal_checkpoint(TRUNCATE);");

		return true;
	} finally {
		await tempDatabase?.closeAsync();
		if (tempFile.exists) tempFile.delete();
		if (pickedFile.uri.startsWith(Paths.cache.uri) && pickedFile.exists)
			pickedFile.delete();
	}
};

const backupService = {
	exportBackup,
	restoreBackup,
};

export default backupService;
