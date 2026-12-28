import CustomText from "@/components/CustomText";
import type ListItemProps from "@/types/ListItemProps";

import { useCallback, useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import AppButton from "@/components/AppButton";
import EmptyState from "@/components/EmptyState";
import FloatingAddButton from "@/components/FloatingAddButton";
import GlassCard from "@/components/GlassCard";
import ListHeader from "@/components/ListHeader";
import Notice from "@/components/Notice";
import ScreenList from "@/components/ScreenList";
import MESSAGES from "@/constants/messageConstants";
import styleConstants from "@/constants/styleConstants";
import useAppDialog from "@/hooks/useAppDialog";
import useDatabaseContext from "@/hooks/useDatabaseContext";
import useThemedStyles from "@/hooks/useThemedStyles";
import recurringService from "@/services/recurringService";
import type RecurringRule from "@/types/RecurringRule";
import type RecurringScreenProps from "@/types/RecurringScreenProps";
import createThemedStyles from "@/utils/createThemedStyles";
import dateUtils from "@/utils/date";
import getErrorMessage from "@/utils/error";
import moneyUtils from "@/utils/money";
import runAfterRender from "@/utils/runAfterRender";
const { deleteRecurringRule, getRecurringKindLabel, getRecurringRules } =
	recurringService;
const { formatDate } = dateUtils;
const { formatMoney } = moneyUtils;

const getRuleDestination = (rule: RecurringRule): string => {
	if (rule.type === "TRANSFER") {
		return `${rule.sourceName} -> ${rule.destinationSourceName ?? ""}`;
	}
	return `${rule.sourceName} · ${rule.investmentName ?? rule.categoryName ?? ""}`;
};

const RecurringScreen = ({
	navigation,
}: RecurringScreenProps): React.JSX.Element => {
	const styles = useThemedStyles(themedStyles);
	const { database, dataVersion, refreshData } = useDatabaseContext();
	const dialog = useAppDialog();
	const [rules, setRules] = useState<readonly RecurringRule[]>([]);
	const [error, setError] = useState("");

	const getScreenData = useCallback(async (): Promise<void> => {
		try {
			setRules(await getRecurringRules(database));
			setError("");
		} catch (caughtError: unknown) {
			setError(getErrorMessage(caughtError));
		}
	}, [database]);

	useEffect(
		() =>
			runAfterRender(() => {
				void getScreenData();
			}),
		[dataVersion, getScreenData],
	);

	const handleDelete = useCallback(
		(rule: RecurringRule): void => {
			dialog.confirm({
				title: MESSAGES.RECURRING.DELETE_TITLE,
				message: rule.reason || getRecurringKindLabel(rule),
				confirmLabel: MESSAGES.COMMON.DELETE,
				variant: "danger",
				onConfirm: () => {
					const processDelete = async (): Promise<void> => {
						try {
							await deleteRecurringRule(database, rule.id);
							refreshData();
						} catch (caughtError: unknown) {
							dialog.showMessage({
								title: MESSAGES.COMMON.UNABLE_TO_DELETE,
								message: getErrorMessage(caughtError),
								variant: "danger",
							});
						}
					};
					void processDelete();
				},
			});
		},
		[database, dialog, refreshData],
	);

	const renderRule = useCallback(
		({ item: rule }: ListItemProps<RecurringRule>): React.JSX.Element => {
			const amountLine = `${getRecurringKindLabel(rule)} · ${formatMoney(rule.amount, rule.sourceCurrencyCode)}${
				rule.toAmount && rule.destinationCurrencyCode
					? ` -> ${formatMoney(rule.toAmount, rule.destinationCurrencyCode)}`
					: ""
			}`;
			return (
				<GlassCard>
					<View style={styles.headingRow}>
						<View style={styles.details}>
							<CustomText style={styles.title}>
								{rule.reason || getRecurringKindLabel(rule)}
							</CustomText>
							<CustomText style={styles.meta}>
								{amountLine}
							</CustomText>
							<CustomText style={styles.meta}>
								{getRuleDestination(rule)}
							</CustomText>
							<CustomText style={styles.meta}>{`${
								rule.frequency === "WEEKLY"
									? MESSAGES.RECURRING.EVERY_WEEK
									: MESSAGES.RECURRING.EVERY_MONTH
							} · ${MESSAGES.RECURRING.NEXT_PREFIX}${formatDate(rule.nextDue)}`}</CustomText>
						</View>
					</View>
					<View style={styles.actions}>
						<AppButton
							icon="create-outline"
							isCompact
							label={MESSAGES.COMMON.EDIT}
							onPress={() =>
								navigation.navigate("RecurringForm", {
									recurringId: rule.id,
								})
							}
							variant="secondary"
						/>
						<AppButton
							icon="trash-outline"
							isCompact
							label={MESSAGES.COMMON.DELETE}
							onPress={() => handleDelete(rule)}
							variant="danger"
						/>
					</View>
				</GlassCard>
			);
		},
		[handleDelete, navigation, styles],
	);

	const listHeader = useMemo(
		() => (
			<ListHeader>
				{error ? <Notice message={error} tone="danger" /> : null}
			</ListHeader>
		),
		[error],
	);

	const listEmpty = useMemo(
		() => (
			<EmptyState
				icon="repeat-outline"
				message={MESSAGES.RECURRING.EMPTY_MESSAGE}
				title={MESSAGES.RECURRING.EMPTY_TITLE}
			/>
		),
		[],
	);

	return (
		<View style={styles.screen}>
			<ScreenList
				ListEmptyComponent={listEmpty}
				ListHeaderComponent={listHeader}
				data={rules}
				keyExtractor={(rule) => rule.id}
				renderItem={renderRule}
			/>
			<FloatingAddButton
				onPress={() => navigation.navigate("RecurringForm")}
			/>
		</View>
	);
};

const { ALIGN, FLEX, FONT_SIZE, FONT_WEIGHT, SPACING } = styleConstants;

const themedStyles = createThemedStyles((COLORS) =>
	StyleSheet.create({
		screen: {
			flex: FLEX.FILL,
			backgroundColor: COLORS.background,
		},
		headingRow: {
			flexDirection: FLEX.ROW,
			justifyContent: ALIGN.SPACE_BETWEEN,
			alignItems: ALIGN.START,
			gap: SPACING.S10,
		},
		details: {
			flex: FLEX.FILL,
			gap: SPACING.S3,
		},
		title: {
			color: COLORS.text,
			fontSize: FONT_SIZE.S16,
			fontWeight: FONT_WEIGHT.BLACK,
		},
		meta: {
			color: COLORS.textMuted,
			fontSize: FONT_SIZE.S12,
		},
		actions: {
			flexDirection: FLEX.ROW,
			justifyContent: ALIGN.END,
			gap: SPACING.S8,
			marginTop: SPACING.S12,
		},
	}),
);

export default RecurringScreen;
