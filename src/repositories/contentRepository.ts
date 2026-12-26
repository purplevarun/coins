import type { SQLiteDatabase } from "expo-sqlite";

import type CardDetails from "@/types/CardDetails";
import type CardEntry from "@/types/CardEntry";
import type PasswordEntry from "@/types/PasswordEntry";

const getPasswordRows = async (
	database: SQLiteDatabase,
): Promise<readonly PasswordEntry[]> =>
	database.getAllAsync<PasswordEntry>(`
		SELECT
			id,
			title,
			username,
			password,
			created_at AS createdAt,
			updated_at AS updatedAt
		FROM passwords
		ORDER BY lower(title);
	`);

const getPasswordRow = async (
	database: SQLiteDatabase,
	id: string,
): Promise<PasswordEntry | null> =>
	database.getFirstAsync<PasswordEntry>(
		`
			SELECT
				id, title, username, password,
				created_at AS createdAt, updated_at AS updatedAt
			FROM passwords
			WHERE id = ?;
		`,
		id,
	);

const upsertPasswordRow = async (
	database: SQLiteDatabase,
	entry: PasswordEntry,
): Promise<void> => {
	const result = await database.runAsync(
		`
			UPDATE passwords
			SET title = ?, username = ?, password = ?, updated_at = ?
			WHERE id = ?;
		`,
		entry.title,
		entry.username,
		entry.password,
		entry.updatedAt,
		entry.id,
	);
	if (result.changes > 0) return;
	await database.runAsync(
		`
			INSERT INTO passwords (
				id, title, username, password, created_at, updated_at
			) VALUES (?, ?, ?, ?, ?, ?);
		`,
		entry.id,
		entry.title,
		entry.username,
		entry.password,
		entry.createdAt,
		entry.updatedAt,
	);
};

const CARD_SELECT = `
		SELECT
			card.id,
			card.name,
			card.card_number AS cardNumber,
			card.card_type AS cardType,
			card.expiry,
			card.cvv,
			card.pin,
			card.network,
			COALESCE(details.holder_name, '') AS holderName,
			COALESCE(details.father_name, '') AS fatherName,
			COALESCE(details.dob, '') AS dob,
			COALESCE(details.gender, '') AS gender,
			card.created_at AS createdAt,
			card.updated_at AS updatedAt
		FROM cards card
		LEFT JOIN card_details details ON details.card_id = card.id
`;

const getCardRows = async (
	database: SQLiteDatabase,
): Promise<readonly CardEntry[]> =>
	database.getAllAsync<CardEntry>(`
		${CARD_SELECT}
		ORDER BY lower(card.name);
	`);

const getCardRow = async (
	database: SQLiteDatabase,
	id: string,
): Promise<CardEntry | null> =>
	database.getFirstAsync<CardEntry>(
		`
			${CARD_SELECT}
			WHERE card.id = ?;
		`,
		id,
	);

const upsertCardRow = async (
	database: SQLiteDatabase,
	entry: CardEntry,
): Promise<void> => {
	const result = await database.runAsync(
		`
			UPDATE cards
			SET name = ?, card_number = ?, card_type = ?, expiry = ?, cvv = ?,
				pin = ?, network = ?, updated_at = ?
			WHERE id = ?;
		`,
		entry.name,
		entry.cardNumber,
		entry.cardType,
		entry.expiry,
		entry.cvv,
		entry.pin,
		entry.network,
		entry.updatedAt,
		entry.id,
	);
	if (result.changes > 0) return;
	await database.runAsync(
		`
			INSERT INTO cards (
				id, name, card_number, card_type, expiry, cvv, pin, network,
				created_at, updated_at
			) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
		`,
		entry.id,
		entry.name,
		entry.cardNumber,
		entry.cardType,
		entry.expiry,
		entry.cvv,
		entry.pin,
		entry.network,
		entry.createdAt,
		entry.updatedAt,
	);
};

const upsertCardDetailsRow = async (
	database: SQLiteDatabase,
	entry: CardDetails,
): Promise<void> => {
	const result = await database.runAsync(
		`
			UPDATE card_details
			SET holder_name = ?, father_name = ?, dob = ?, gender = ?
			WHERE card_id = ?;
		`,
		entry.holderName,
		entry.fatherName,
		entry.dob,
		entry.gender,
		entry.cardId,
	);
	if (result.changes > 0) return;
	await database.runAsync(
		`
			INSERT INTO card_details (
				card_id, holder_name, father_name, dob, gender
			) VALUES (?, ?, ?, ?, ?);
		`,
		entry.cardId,
		entry.holderName,
		entry.fatherName,
		entry.dob,
		entry.gender,
	);
};

const deleteContentRow = async (
	database: SQLiteDatabase,
	tableName: "passwords" | "cards",
	id: string,
): Promise<void> => {
	await database.runAsync(`DELETE FROM ${tableName} WHERE id = ?;`, id);
};

const contentRepository = {
	deleteContentRow,
	getCardRow,
	getCardRows,
	getPasswordRow,
	getPasswordRows,
	upsertCardDetailsRow,
	upsertCardRow,
	upsertPasswordRow,
};

export default contentRepository;
