import type NotificationAmountSampleRow from "@/types/NotificationAmountSampleRow";
import type NotificationAnomalyCandidateRow from "@/types/NotificationAnomalyCandidateRow";
import type NotificationCountRow from "@/types/NotificationCountRow";
import type NotificationDebitTotalRow from "@/types/NotificationDebitTotalRow";
import type NotificationIdRow from "@/types/NotificationIdRow";
import type NotificationInsert from "@/types/NotificationInsert";
import type NotificationLargestExpenseRow from "@/types/NotificationLargestExpenseRow";
import type NotificationRow from "@/types/NotificationRow";
import type NotificationSpendDayRow from "@/types/NotificationSpendDayRow";
import type NotificationTopCategoryRow from "@/types/NotificationTopCategoryRow";
import type { SQLiteDatabase } from "expo-sqlite";

const insertNotificationRow = async (
	database: SQLiteDatabase,
	notification: NotificationInsert,
): Promise<void> => {
	const existing = await database.getFirstAsync<NotificationIdRow>(
		"SELECT id FROM notifications WHERE dedupe_key = ?;",
		notification.dedupeKey,
	);
	if (existing) return;
	await database.runAsync(
		`INSERT INTO notifications (id, kind, dedupe_key, title, body, created_at)
		 VALUES (?, ?, ?, ?, ?, ?);`,
		notification.id,
		notification.kind,
		notification.dedupeKey,
		notification.title,
		notification.body,
		notification.createdAt,
	);
};

const getNotificationRows = async (
	database: SQLiteDatabase,
	limit: number,
): Promise<readonly NotificationRow[]> =>
	database.getAllAsync<NotificationRow>(
		"SELECT * FROM notifications ORDER BY created_at DESC, id DESC LIMIT ?;",
		limit,
	);

const countUnreadNotificationRows = async (
	database: SQLiteDatabase,
): Promise<number> =>
	(
		await database.getFirstAsync<NotificationCountRow>(
			"SELECT COUNT(*) AS count FROM notifications WHERE read_at IS NULL;",
		)
	)?.count ?? 0;

const markNotificationReadRow = async (
	database: SQLiteDatabase,
	id: string,
	readAt: number,
): Promise<void> => {
	await database.runAsync(
		"UPDATE notifications SET read_at = ? WHERE id = ? AND read_at IS NULL;",
		readAt,
		id,
	);
};

const markAllNotificationsReadRow = async (
	database: SQLiteDatabase,
	readAt: number,
): Promise<void> => {
	await database.runAsync(
		"UPDATE notifications SET read_at = ? WHERE read_at IS NULL;",
		readAt,
	);
};

const deleteNotificationRow = async (
	database: SQLiteDatabase,
	id: string,
): Promise<void> => {
	await database.runAsync("DELETE FROM notifications WHERE id = ?;", id);
};

const deleteAllNotificationRows = async (
	database: SQLiteDatabase,
): Promise<void> => {
	await database.runAsync("DELETE FROM notifications;");
};

const deleteNotificationsBeforeRow = async (
	database: SQLiteDatabase,
	createdBefore: number,
): Promise<void> => {
	await database.runAsync(
		"DELETE FROM notifications WHERE created_at < ?;",
		createdBefore,
	);
};

const APPLICABLE_DEBIT_JOIN = `
	INNER JOIN transactions t ON t.id = i.transaction_id
		AND t.type = 'DEBIT' AND COALESCE(t.is_applicable, 1) = 1
	INNER JOIN sources s ON s.id = i.source_id AND s.currency_code = 'INR'
`;

const getAnomalyCandidateRows = async (
	database: SQLiteDatabase,
	createdSince: number,
): Promise<readonly NotificationAnomalyCandidateRow[]> =>
	database.getAllAsync<NotificationAnomalyCandidateRow>(
		`SELECT i.id, i.category_id, i.amount, c.name AS category_name,
			s.currency_code, t.reason
		FROM transaction_items i
		INNER JOIN transactions t ON t.id = i.transaction_id
			AND t.type = 'DEBIT' AND COALESCE(t.is_applicable, 1) = 1
		INNER JOIN categories c ON c.id = i.category_id
		INNER JOIN sources s ON s.id = i.source_id
		WHERE i.created_at >= ?;`,
		createdSince,
	);

const getAnomalySampleRows = async (
	database: SQLiteDatabase,
	categoryId: string,
	currencyCode: string,
	excludeItemId: string,
	createdSince: number,
): Promise<readonly NotificationAmountSampleRow[]> =>
	database.getAllAsync<NotificationAmountSampleRow>(
		`SELECT i.amount FROM transaction_items i
		INNER JOIN transactions t ON t.id = i.transaction_id
			AND t.type = 'DEBIT' AND COALESCE(t.is_applicable, 1) = 1
		INNER JOIN sources s ON s.id = i.source_id
		WHERE i.category_id = ? AND s.currency_code = ? AND i.id != ?
			AND i.created_at >= ?;`,
		categoryId,
		currencyCode,
		excludeItemId,
		createdSince,
	);

const getTopCategoryRow = async (
	database: SQLiteDatabase,
	start: number,
	end: number,
): Promise<NotificationTopCategoryRow | null> =>
	database.getFirstAsync<NotificationTopCategoryRow>(
		`SELECT c.name AS name, SUM(CAST(i.amount AS REAL)) AS total
		FROM transaction_items i
		INNER JOIN categories c ON c.id = i.category_id
		${APPLICABLE_DEBIT_JOIN}
		WHERE t.transaction_at BETWEEN ? AND ?
		GROUP BY i.category_id ORDER BY total DESC LIMIT 1;`,
		start,
		end,
	);

const getDebitTotalRow = async (
	database: SQLiteDatabase,
	start: number,
	end: number,
): Promise<NotificationDebitTotalRow | null> =>
	database.getFirstAsync<NotificationDebitTotalRow>(
		`SELECT SUM(CAST(i.amount AS REAL)) AS total
		FROM transaction_items i
		${APPLICABLE_DEBIT_JOIN}
		WHERE t.transaction_at BETWEEN ? AND ?;`,
		start,
		end,
	);

const getBusiestSpendDayRow = async (
	database: SQLiteDatabase,
	start: number,
	end: number,
): Promise<NotificationSpendDayRow | null> =>
	database.getFirstAsync<NotificationSpendDayRow>(
		`SELECT strftime('%Y-%m-%d', t.transaction_at / 1000, 'unixepoch', 'localtime') AS day,
			SUM(CAST(i.amount AS REAL)) AS total
		FROM transaction_items i
		${APPLICABLE_DEBIT_JOIN}
		WHERE t.transaction_at BETWEEN ? AND ?
		GROUP BY day ORDER BY total DESC LIMIT 1;`,
		start,
		end,
	);

const getMonthTransactionCountRow = async (
	database: SQLiteDatabase,
	start: number,
	end: number,
): Promise<NotificationCountRow | null> =>
	database.getFirstAsync<NotificationCountRow>(
		`SELECT COUNT(*) AS count
		FROM transactions t
		WHERE COALESCE(t.is_applicable, 1) = 1
			AND t.transaction_at BETWEEN ? AND ?;`,
		start,
		end,
	);

const getLargestExpenseRow = async (
	database: SQLiteDatabase,
	start: number,
	end: number,
): Promise<NotificationLargestExpenseRow | null> =>
	database.getFirstAsync<NotificationLargestExpenseRow>(
		`SELECT i.amount, c.name AS name, t.reason AS reason
		FROM transaction_items i
		INNER JOIN categories c ON c.id = i.category_id
		${APPLICABLE_DEBIT_JOIN}
		WHERE t.transaction_at BETWEEN ? AND ?
		ORDER BY CAST(i.amount AS REAL) DESC LIMIT 1;`,
		start,
		end,
	);

const notificationRepository = {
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
};

export default notificationRepository;
