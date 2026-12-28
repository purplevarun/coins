import CustomText from "@/components/CustomText";

import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import AppButton from "@/components/AppButton";
import DateField from "@/components/DateField";
import GlassCard from "@/components/GlassCard";
import Notice from "@/components/Notice";
import ScreenContainer from "@/components/ScreenContainer";
import SegmentedControl from "@/components/SegmentedControl";
import SelectField from "@/components/SelectField";
import TextField from "@/components/TextField";
import appConstants from "@/constants/appConstants";
import financeConstants from "@/constants/financeConstants";
import MESSAGES from "@/constants/messageConstants";
import styleConstants from "@/constants/styleConstants";
import useDatabaseContext from "@/hooks/useDatabaseContext";
import useThemedStyles from "@/hooks/useThemedStyles";
import categoryService from "@/services/categoryService";
import investmentService from "@/services/investmentService";
import recurringService from "@/services/recurringService";
import sourceService from "@/services/sourceService";
import type Category from "@/types/Category";
import type Investment from "@/types/Investment";
import type RecurringFormScreenProps from "@/types/RecurringFormScreenProps";
import type RecurringFrequency from "@/types/RecurringFrequency";
import type RecurringKind from "@/types/RecurringKind";
import type SelectOption from "@/types/SelectOption";
import type Source from "@/types/Source";
import createThemedStyles from "@/utils/createThemedStyles";
import getErrorMessage from "@/utils/error";
const { DEFAULT_CURRENCY_CODE } = appConstants;
const { getCategories } = categoryService;
const { getInvestments } = investmentService;
const { getRecurringKind, getRecurringRule, saveRecurringRule } =
	recurringService;
const { getSources } = sourceService;

const {
	CATEGORY_KIND_LABELS,
	RECURRING_FREQUENCY_OPTIONS,
	RECURRING_KIND_OPTIONS,
	RECURRING_KINDS,
} = financeConstants;

const RecurringFormScreen = ({
	navigation,
	route,
}: RecurringFormScreenProps): React.JSX.Element => {
	const styles = useThemedStyles(themedStyles);
	const recurringId = route.params?.recurringId;
	const { database, refreshData } = useDatabaseContext();
	const [kind, setKind] = useState<RecurringKind>("GENERAL_DEBIT");
	const [amount, setAmount] = useState("");
	const [toAmount, setToAmount] = useState("");
	const [sourceId, setSourceId] = useState("");
	const [destinationSourceId, setDestinationSourceId] = useState("");
	const [categoryId, setCategoryId] = useState("");
	const [investmentId, setInvestmentId] = useState("");
	const [firstDue, setFirstDue] = useState(() => Date.now());
	const [frequency, setFrequency] = useState<RecurringFrequency>("WEEKLY");
	const [reason, setReason] = useState("");
	const [sources, setSources] = useState<readonly Source[]>([]);
	const [categories, setCategories] = useState<readonly Category[]>([]);
	const [investments, setInvestments] = useState<readonly Investment[]>([]);
	const [isSaving, setIsSaving] = useState(false);
	const [error, setError] = useState("");

	useEffect(() => {
		const getFormData = async (): Promise<void> => {
			try {
				const [
					loadedSources,
					loadedCategories,
					loadedInvestments,
					rule,
				] = await Promise.all([
					getSources(database),
					getCategories(database),
					getInvestments(database),
					recurringId
						? getRecurringRule(database, recurringId)
						: Promise.resolve(null),
				]);
				setSources(loadedSources);
				setCategories(loadedCategories);
				setInvestments(loadedInvestments);
				if (rule) {
					setKind(getRecurringKind(rule));
					setAmount(rule.amount);
					setToAmount(rule.toAmount ?? "");
					setSourceId(rule.sourceId);
					setDestinationSourceId(rule.destinationSourceId ?? "");
					setCategoryId(rule.categoryId ?? "");
					setInvestmentId(rule.investmentId ?? "");
					setFirstDue(rule.nextDue);
					setFrequency(rule.frequency);
					setReason(rule.reason);
				}
			} catch (caughtError: unknown) {
				setError(getErrorMessage(caughtError));
			}
		};
		void getFormData();
	}, [database, recurringId]);

	const isTransfer = kind === "TRANSFER";
	const isInvestment =
		kind === "INVESTMENT_DEBIT" || kind === "INVESTMENT_CREDIT";
	const isCategoryKind = !isTransfer && !isInvestment;

	const sourceOptions: readonly SelectOption[] = sources.map((source) => ({
		label: source.name,
		value: source.id,
		description: source.currencyCode,
	}));
	const categoryOptions: readonly SelectOption[] = categories.map(
		(category) => ({
			label: category.name,
			value: category.id,
			description: CATEGORY_KIND_LABELS[category.kind],
		}),
	);
	const investmentOptions: readonly SelectOption[] = investments.map(
		(investment) => ({
			label: investment.name,
			value: investment.id,
		}),
	);

	const handleSave = async (): Promise<void> => {
		setIsSaving(true);
		setError("");
		try {
			const kindParts = RECURRING_KINDS[kind];
			await saveRecurringRule(database, {
				id: recurringId,
				classification: kindParts.classification,
				type: kindParts.type,
				amount,
				toAmount: isTransfer ? toAmount : undefined,
				sourceId,
				destinationSourceId: isTransfer
					? destinationSourceId
					: undefined,
				categoryId: isCategoryKind ? categoryId : undefined,
				investmentId: isInvestment ? investmentId : undefined,
				frequency,
				firstDue,
				reason,
			});
			refreshData();
			navigation.goBack();
		} catch (caughtError: unknown) {
			setError(getErrorMessage(caughtError));
		} finally {
			setIsSaving(false);
		}
	};

	return (
		<ScreenContainer>
			<GlassCard>
				<View style={styles.form}>
					<CustomText style={styles.heading}>
						{recurringId
							? MESSAGES.RECURRING.EDIT_TITLE
							: MESSAGES.RECURRING.NEW_TITLE}
					</CustomText>
					<SelectField
						isSearchable={false}
						label={MESSAGES.RECURRING_FORM.KIND_LABEL}
						onChange={(value) => setKind(value as RecurringKind)}
						options={RECURRING_KIND_OPTIONS}
						value={kind}
					/>
					<TextField
						keyboardType="decimal-pad"
						label={`Amount (${DEFAULT_CURRENCY_CODE})`}
						onChangeText={setAmount}
						placeholder="0.00"
						value={amount}
					/>
					{isTransfer ? (
						<TextField
							keyboardType="decimal-pad"
							label={MESSAGES.RECURRING_FORM.TO_AMOUNT_LABEL}
							onChangeText={setToAmount}
							placeholder="0.00"
							value={toAmount}
						/>
					) : null}
					<SelectField
						label={MESSAGES.RECURRING_FORM.SOURCE_LABEL}
						onChange={setSourceId}
						options={sourceOptions}
						placeholder={MESSAGES.RECURRING_FORM.SELECT_SOURCE}
						value={sourceId}
					/>
					{isTransfer ? (
						<SelectField
							label={MESSAGES.RECURRING_FORM.DESTINATION_LABEL}
							onChange={setDestinationSourceId}
							options={sourceOptions}
							placeholder={
								MESSAGES.RECURRING_FORM.SELECT_DESTINATION
							}
							value={destinationSourceId}
						/>
					) : null}
					{isCategoryKind ? (
						<SelectField
							label={MESSAGES.RECURRING_FORM.CATEGORY_LABEL}
							onChange={setCategoryId}
							options={categoryOptions}
							placeholder={
								MESSAGES.RECURRING_FORM.SELECT_CATEGORY
							}
							value={categoryId}
						/>
					) : null}
					{isInvestment ? (
						<SelectField
							label={MESSAGES.RECURRING_FORM.INVESTMENT_LABEL}
							onChange={setInvestmentId}
							options={investmentOptions}
							placeholder={
								MESSAGES.RECURRING_FORM.SELECT_INVESTMENT
							}
							value={investmentId}
						/>
					) : null}
					<DateField
						label={MESSAGES.RECURRING_FORM.DATE_LABEL}
						onChange={setFirstDue}
						value={firstDue}
					/>
					<SegmentedControl
						onChange={(value) =>
							setFrequency(
								value === "MONTHLY" ? "MONTHLY" : "WEEKLY",
							)
						}
						options={RECURRING_FREQUENCY_OPTIONS}
						value={frequency}
					/>
					<TextField
						label={MESSAGES.RECURRING_FORM.NOTE_LABEL}
						onChangeText={setReason}
						value={reason}
					/>
					{error ? <Notice message={error} tone="danger" /> : null}
					<AppButton
						isLoading={isSaving}
						label={MESSAGES.RECURRING_FORM.SAVE_ACTION}
						onPress={() => void handleSave()}
					/>
				</View>
			</GlassCard>
		</ScreenContainer>
	);
};

const { FONT_SIZE, FONT_WEIGHT, LETTER_SPACING, SPACING } = styleConstants;

const themedStyles = createThemedStyles((COLORS) =>
	StyleSheet.create({
		form: {
			gap: SPACING.S16,
		},
		heading: {
			color: COLORS.text,
			fontSize: FONT_SIZE.S24,
			fontWeight: FONT_WEIGHT.BLACK,
			letterSpacing: LETTER_SPACING.TIGHT,
		},
	}),
);

export default RecurringFormScreen;
