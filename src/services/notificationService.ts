import appConstants from "@/constants/appConstants";
import notificationConstants from "@/constants/notificationConstants";
import notificationRepository from "@/repositories/notificationRepository";
import analysisService from "@/services/analysisService";
import budgetService from "@/services/budgetService";
import settingsService from "@/services/settingsService";
import type NotificationInsert from "@/types/NotificationInsert";
import type NotificationRow from "@/types/NotificationRow";
import dateUtils from "@/utils/date";
import createId from "@/utils/id";
import moneyUtils from "@/utils/money";
import type { SQLiteDatabase } from "expo-sqlite";

const { DEFAULT_CURRENCY_CODE, MILLISECONDS_PER_DAY } = appConstants;
const {
	ANOMALY_LOOKBACK_DAYS,
	ANOMALY_MIN_AMOUNT,
	ANOMALY_MIN_SAMPLES,
	ANOMALY_MULTIPLIER,
	ANOMALY_SAMPLE_DAYS,
	ANOMALY_TITLE,
	BACKUP_BODY,
	BACKUP_NUDGE_DAY,
	BACKUP_NUDGE_HOUR,
	BACKUP_TITLE,
	BUDGET_USAGE_PERCENT,
	FEED_LIMIT,
	INSIGHT_BUDGET_TITLE,
	INSIGHT_COUNT_TITLE,
	INSIGHT_DAY_TITLE,
	INSIGHT_LARGEST_TITLE,
	INSIGHT_MOM_TITLE,
	INSIGHT_TOP_TITLE,
	IST_OFFSET_MINUTES,
	PRUNE_DAYS,
} = notificationConstants;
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
const { getAnalysisSummary } = analysisService;
const { getBudgets } = budgetService;
const { getLastBackupAt } = settingsService;
const { formatDate, getAnalysisDateRange, shiftAnalysisAnchor } = dateUtils;
const {
	compareMoney,
	formatMoney,
	formatMoneyPercentage,
	subtractMoney,
	ZERO_AMOUNT,
} = moneyUtils;

const insert = (
	database: SQLiteDatabase,
	notification: Omit<NotificationInsert, "createdAt" | "id">,
	now: Date,
): Promise<void> =>
	insertNotificationRow(database, {
		...notification,
		createdAt: now.getTime(),
		id: createId(),
	});

const generateBackupNudge = async (
	database: SQLiteDatabase,
	now: Date,
): Promise<void> => {
	const istNow = new Date(now.getTime() + IST_OFFSET_MINUTES * 60_000);
	if (
		istNow.getUTCDay() !== BACKUP_NUDGE_DAY ||
		istNow.getUTCHours() < BACKUP_NUDGE_HOUR
	)
		return;
	const nudgeAt =
		Date.UTC(
			istNow.getUTCFullYear(),
			istNow.getUTCMonth(),
			istNow.getUTCDate(),
			BACKUP_NUDGE_HOUR,
		) -
		IST_OFFSET_MINUTES * 60_000;
	const lastBackupAt = await getLastBackupAt(database);
	if (lastBackupAt !== null && lastBackupAt >= nudgeAt) return;
	await insert(
		database,
		{
			body: BACKUP_BODY,
			dedupeKey: `backup:${istNow.toISOString().slice(0, 10)}`,
			kind: "backup",
			title: BACKUP_TITLE,
		},
		now,
	);
};

const generateAnomalyAlerts = async (
	database: SQLiteDatabase,
	now: Date,
): Promise<void> => {
	const candidates = await getAnomalyCandidateRows(
		database,
		now.getTime() - ANOMALY_LOOKBACK_DAYS * MILLISECONDS_PER_DAY,
	);
	const sampleSince =
		now.getTime() - ANOMALY_SAMPLE_DAYS * MILLISECONDS_PER_DAY;
	for (const candidate of candidates) {
		const candidateAmount = Number(candidate.amount);
		if (!candidateAmount) continue;
		const amounts = (
			await getAnomalySampleRows(
				database,
				candidate.category_id,
				candidate.currency_code,
				candidate.id,
				sampleSince,
			)
		)
			.map((row) => Number(row.amount))
			.sort((left, right) => left - right);
		const median = amounts[amounts.length >> 1];
		if (
			amounts.length < ANOMALY_MIN_SAMPLES ||
			!median ||
			candidateAmount <= median * ANOMALY_MULTIPLIER ||
			candidateAmount <= ANOMALY_MIN_AMOUNT
		)
			continue;
		const ratio = Math.round(candidateAmount / median);
		await insert(
			database,
			{
				body: `${formatMoney(candidate.amount, candidate.currency_code)} on ${candidate.category_name} — about ${ratio}x your usual ${candidate.category_name} spend.`,
				dedupeKey: `anomaly:${candidate.id}`,
				kind: "anomaly",
				title: ANOMALY_TITLE,
			},
			now,
		);
	}
};

const generateInsights = async (
	database: SQLiteDatabase,
	now: Date,
): Promise<void> => {
	const dayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
	const monthRange = getAnalysisDateRange("MONTH", now);
	const previousRange = getAnalysisDateRange(
		"MONTH",
		shiftAnalysisAnchor("MONTH", now, -1),
	);
	const [
		topCategory,
		monthTotal,
		previousTotal,
		largest,
		budgets,
		summary,
		busiestDay,
		monthCount,
	] = await Promise.all([
		getTopCategoryRow(database, monthRange.start, monthRange.end),
		getDebitTotalRow(database, monthRange.start, monthRange.end),
		getDebitTotalRow(database, previousRange.start, previousRange.end),
		getLargestExpenseRow(database, monthRange.start, monthRange.end),
		getBudgets(database),
		getAnalysisSummary(database, {
			dateRange: monthRange,
			isNativeCurrency: false,
		}),
		getBusiestSpendDayRow(database, monthRange.start, monthRange.end),
		getMonthTransactionCountRow(database, monthRange.start, monthRange.end),
	]);
	const insights: Omit<
		NotificationInsert,
		"createdAt" | "dedupeKey" | "id"
	>[] = [];
	if (topCategory && monthTotal?.total) {
		insights.push({
			body: `${topCategory.name} is your biggest category this month — ${formatMoneyPercentage(String(topCategory.total), String(monthTotal.total))} of your spend.`,
			kind: "insight",
			title: INSIGHT_TOP_TITLE,
		});
	}
	if (monthTotal?.total && previousTotal?.total) {
		const delta = Math.round(
			((monthTotal.total - previousTotal.total) / previousTotal.total) *
				100,
		);
		insights.push({
			body: `You've spent ${formatMoney(monthTotal.total.toFixed(2), DEFAULT_CURRENCY_CODE)} so far this month — ${Math.abs(delta)}% ${delta >= 0 ? "more" : "less"} than all of last month.`,
			kind: "insight",
			title: INSIGHT_MOM_TITLE,
		});
	}
	if (largest) {
		const reasonSuffix =
			largest.reason && largest.reason !== largest.name
				? ` (${largest.reason})`
				: "";
		insights.push({
			body: `Your biggest expense this month was ${formatMoney(largest.amount, DEFAULT_CURRENCY_CODE)} on ${largest.name}${reasonSuffix}.`,
			kind: "insight",
			title: INSIGHT_LARGEST_TITLE,
		});
	}
	if (busiestDay?.total) {
		insights.push({
			body: `${formatDate(new Date(`${busiestDay.day}T00:00:00`).getTime())} was your biggest spending day — ${formatMoney(busiestDay.total.toFixed(2), DEFAULT_CURRENCY_CODE)} spent.`,
			kind: "insight",
			title: INSIGHT_DAY_TITLE,
		});
	}
	if (monthCount?.count) {
		insights.push({
			body: `You've logged ${monthCount.count} transactions so far this month.`,
			kind: "insight",
			title: INSIGHT_COUNT_TITLE,
		});
	}
	for (const budget of budgets) {
		if (budget.period !== "MONTHLY") continue;
		const spent = summary.categories
			.filter(
				(row) =>
					row.categoryId === budget.categoryId &&
					row.currencyCode === DEFAULT_CURRENCY_CODE,
			)
			.reduce(
				(total, row) =>
					subtractMoney(
						total,
						subtractMoney(row.credits, row.debits),
					),
				ZERO_AMOUNT,
			);
		const usage =
			(Number(
				compareMoney(spent, ZERO_AMOUNT) > 0 ? spent : ZERO_AMOUNT,
			) /
				Math.max(Number(budget.amount), 1)) *
			100;
		if (usage < BUDGET_USAGE_PERCENT) continue;
		insights.push({
			body: `${budget.categoryName} is at ${Math.round(usage)}% of its monthly budget — ${formatMoney(spent, DEFAULT_CURRENCY_CODE)} of ${formatMoney(budget.amount, DEFAULT_CURRENCY_CODE)}.`,
			kind: "budget",
			title: INSIGHT_BUDGET_TITLE,
		});
	}
	const insight = insights.slice(
		Math.floor(now.getTime() / MILLISECONDS_PER_DAY) % insights.length,
	)[0];
	if (!insight) return;
	await insert(
		database,
		{ ...insight, dedupeKey: `insight:daily:${dayKey}` },
		now,
	);
};

const generateNotifications = async (
	database: SQLiteDatabase,
	now = new Date(),
): Promise<void> => {
	await deleteNotificationsBeforeRow(
		database,
		now.getTime() - PRUNE_DAYS * MILLISECONDS_PER_DAY,
	);
	await generateBackupNudge(database, now);
	await generateAnomalyAlerts(database, now);
	await generateInsights(database, now);
};

const getNotifications = async (
	database: SQLiteDatabase,
): Promise<readonly NotificationRow[]> =>
	getNotificationRows(database, FEED_LIMIT);

const getUnreadCount = async (database: SQLiteDatabase): Promise<number> =>
	countUnreadNotificationRows(database);

const markRead = async (database: SQLiteDatabase, id: string): Promise<void> =>
	markNotificationReadRow(database, id, Date.now());

const markAllRead = async (database: SQLiteDatabase): Promise<void> =>
	markAllNotificationsReadRow(database, Date.now());

const clearNotification = async (
	database: SQLiteDatabase,
	id: string,
): Promise<void> => deleteNotificationRow(database, id);

const clearAllNotifications = async (database: SQLiteDatabase): Promise<void> =>
	deleteAllNotificationRows(database);

const notificationService = {
	clearAllNotifications,
	clearNotification,
	generateNotifications,
	getNotifications,
	getUnreadCount,
	markAllRead,
	markRead,
};

export default notificationService;
