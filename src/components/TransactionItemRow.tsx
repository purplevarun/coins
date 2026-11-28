import CustomText from "@/components/CustomText";
import HeaderIconButton from "@/components/HeaderIconButton";
import ModalTextField from "@/components/ModalTextField";
import SelectField from "@/components/SelectField";
import MESSAGES from "@/constants/messageConstants";
import styleConstants from "@/constants/styleConstants";
import useThemedStyles from "@/hooks/useThemedStyles";
import type TransactionItemRowProps from "@/types/TransactionItemRowProps";
import createThemedStyles from "@/utils/createThemedStyles";
import type { ReactElement } from "react";
import { StyleSheet, View } from "react-native";

const TransactionItemRow = ({
	item,
	position,
	count,
	isDisabled = false,
	currencyCode,
	entityLabel,
	entityOptions,
	entityPlaceholder,
	entityValue,
	entityName,
	isToAmountDisabled = false,
	sourceLabel,
	sourceName,
	sourceOptions,
	sourcePlaceholder,
	sourceValue,
	toCurrencyCode,
	onAmountChange,
	onEntityChange,
	onSourceChange,
	onToAmountChange,
	onNext,
	onPrevious,
	onRemove,
}: TransactionItemRowProps): React.JSX.Element => {
	const styles = useThemedStyles(themedStyles);
	const hasSecondaryRow =
		onSourceChange !== undefined || onToAmountChange !== undefined;
	const fieldNodes: ReactElement[] = [
		<ModalTextField
			key="amount"
			isDisabled={isDisabled}
			keyboardType="decimal-pad"
			label={`Amount${currencyCode ? ` (${currencyCode})` : ""}`}
			placeholder="0.00"
			value={item.amount}
			onChange={onAmountChange}
		/>,
		<SelectField
			key="entity"
			label={entityLabel}
			placeholder={entityPlaceholder}
			value={entityValue ?? ""}
			onChange={onEntityChange}
			options={
				entityValue &&
				!entityOptions.some((option) => option.value === entityValue)
					? [
							{
								value: entityValue,
								label: entityName ?? entityLabel,
							},
							...entityOptions,
						]
					: entityOptions
			}
		/>,
	];
	if (hasSecondaryRow && onToAmountChange) {
		fieldNodes.push(
			<ModalTextField
				key="toAmount"
				isDisabled={isDisabled || isToAmountDisabled}
				keyboardType="decimal-pad"
				label={`To amount${toCurrencyCode ? ` (${toCurrencyCode})` : ""}`}
				placeholder="0.00"
				value={item.toAmount ?? ""}
				onChange={onToAmountChange}
			/>,
		);
	}
	if (onSourceChange) {
		fieldNodes.push(
			<SelectField
				key="source"
				label={sourceLabel ?? "Source"}
				placeholder={sourcePlaceholder ?? "Select source"}
				value={sourceValue ?? ""}
				onChange={onSourceChange}
				options={
					sourceValue &&
					sourceOptions &&
					!sourceOptions.some(
						(option) => option.value === sourceValue,
					)
						? [
								{
									value: sourceValue,
									label:
										sourceName ?? sourceLabel ?? "Source",
								},
								...sourceOptions,
							]
						: (sourceOptions ?? [])
				}
			/>,
		);
	}
	const fieldRows: ReactElement[][] = [];
	for (let index = 0; index < fieldNodes.length; index += 2) {
		fieldRows.push(fieldNodes.slice(index, index + 2));
	}
	return (
		<View style={styles.item}>
			<View style={styles.itemHeading}>
				<View style={styles.itemHeadingNav}>
					{count > 1 ? (
						<HeaderIconButton
							icon="chevron-back"
							isDisabled={isDisabled || position === 0}
							accessibilityLabel={
								MESSAGES.TRANSACTION_FORM.PREVIOUS_ITEM
							}
							onPress={onPrevious}
						/>
					) : null}
					<CustomText
						style={styles.itemTitle}
					>{`Item ${position + 1} of ${count}`}</CustomText>
					{count > 1 ? (
						<HeaderIconButton
							icon="chevron-forward"
							isDisabled={isDisabled || position === count - 1}
							accessibilityLabel={
								MESSAGES.TRANSACTION_FORM.NEXT_ITEM
							}
							onPress={onNext}
						/>
					) : null}
				</View>
				{count > 1 ? (
					<HeaderIconButton
						icon="close-outline"
						isDisabled={isDisabled}
						accessibilityLabel={`Remove item ${position + 1}`}
						onPress={onRemove}
					/>
				) : null}
			</View>
			<View style={styles.itemFields}>
				{fieldRows.map((row) => (
					<View
						key={row.map((field) => field.key).join("/")}
						style={styles.fieldsRow}
					>
						{row.map((field) => (
							<View key={field.key} style={styles.fieldColumn}>
								{field}
							</View>
						))}
					</View>
				))}
			</View>
		</View>
	);
};

const { ALIGN, FLEX, FONT_SIZE, FONT_WEIGHT, SIZES, SPACING } = styleConstants;

const themedStyles = createThemedStyles((COLORS) =>
	StyleSheet.create({
		item: { gap: SPACING.S12 },
		itemHeading: {
			flexDirection: FLEX.ROW,
			alignItems: ALIGN.CENTER,
			justifyContent: ALIGN.SPACE_BETWEEN,
			minHeight: SIZES.S44,
		},
		itemHeadingNav: {
			flexDirection: FLEX.ROW,
			alignItems: ALIGN.CENTER,
			gap: SPACING.S8,
		},
		itemTitle: {
			color: COLORS.text,
			fontSize: FONT_SIZE.S15,
			fontWeight: FONT_WEIGHT.BOLD,
		},
		itemFields: {
			gap: SPACING.S12,
		},
		fieldsRow: {
			flexDirection: FLEX.ROW,
			gap: SPACING.S12,
		},
		fieldColumn: { flex: FLEX.FILL, minWidth: 0 },
	}),
);

export default TransactionItemRow;
