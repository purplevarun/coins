import CustomText from "@/components/CustomText";

import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import AppButton from "@/components/AppButton";
import GlassCard from "@/components/GlassCard";
import Notice from "@/components/Notice";
import ScreenContainer from "@/components/ScreenContainer";
import SelectField from "@/components/SelectField";
import TextField from "@/components/TextField";
import financeConstants from "@/constants/financeConstants";
import MESSAGES from "@/constants/messageConstants";
import styleConstants from "@/constants/styleConstants";
import useAppDialog from "@/hooks/useAppDialog";
import useDatabaseContext from "@/hooks/useDatabaseContext";
import useThemedStyles from "@/hooks/useThemedStyles";
import cardService from "@/services/cardService";
import passwordService from "@/services/passwordService";
import type CardType from "@/types/CardType";
import type VaultFormScreenProps from "@/types/VaultFormScreenProps";
import createThemedStyles from "@/utils/createThemedStyles";
import getErrorMessage from "@/utils/error";
const { deleteCard, getCard, saveCard } = cardService;
const { deletePassword, getPassword, savePassword } = passwordService;

const formatCardNumberInput = (digits: string): string => {
	const sizes = /^3[47]/.test(digits) ? [4, 6, 5] : [4, 4, 4, 4];
	const parts: string[] = [];
	let index = 0;
	for (const size of sizes) {
		if (index >= digits.length) break;
		parts.push(digits.slice(index, index + size));
		index += size;
	}
	if (index < digits.length) parts.push(digits.slice(index));
	return parts.join(" ");
};

const formatExpiryInput = (raw: string, previous: string): string => {
	const digits = raw.replace(/\D/g, "").slice(0, 4);
	if (digits.length > 2) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
	if (
		digits.length === 2 &&
		(raw.length > previous.length || raw.endsWith("/"))
	)
		return `${digits}/`;
	return digits;
};

const VaultFormScreen = ({
	navigation,
	route,
}: VaultFormScreenProps): React.JSX.Element => {
	const styles = useThemedStyles(themedStyles);
	const { kind, entryId } = route.params;
	const { database, refreshData } = useDatabaseContext();
	const dialog = useAppDialog();
	const [title, setTitle] = useState("");
	const [username, setUsername] = useState("");
	const [password, setPassword] = useState("");
	const [cardNumber, setCardNumber] = useState("");
	const [cardType, setCardType] = useState<CardType>("CREDIT_CARD");
	const [expiry, setExpiry] = useState("");
	const [cvv, setCvv] = useState("");
	const [pin, setPin] = useState("");
	const [network, setNetwork] = useState("");
	const [isSaving, setIsSaving] = useState(false);
	const [error, setError] = useState("");
	const [holderName, setHolderName] = useState("");
	const [fatherName, setFatherName] = useState("");
	const [dob, setDob] = useState("");
	const [gender, setGender] = useState("");

	useEffect(() => {
		const getEntry = async (): Promise<void> => {
			if (!entryId) {
				return;
			}
			try {
				if (kind === "PASSWORD") {
					const entry = await getPassword(database, entryId);
					if (entry) {
						setTitle(entry.title);
						setUsername(entry.username);
						setPassword(entry.password);
					}
					return;
				}
				const entry = await getCard(database, entryId);
				if (entry) {
					setTitle(entry.name);
					setCardNumber(entry.cardNumber);
					setCardType(entry.cardType);
					setExpiry(entry.expiry);
					setCvv(entry.cvv);
					setPin(entry.pin);
					setNetwork(entry.network);
					setHolderName(entry.holderName);
					setFatherName(entry.fatherName);
					setDob(entry.dob);
					setGender(entry.gender);
				}
			} catch (caughtError: unknown) {
				setError(getErrorMessage(caughtError));
			}
		};
		void getEntry();
	}, [database, entryId, kind]);

	const handleSave = async (): Promise<void> => {
		setIsSaving(true);
		setError("");
		try {
			if (kind === "PASSWORD") {
				await savePassword(database, {
					id: entryId,
					title,
					username,
					password,
				});
			} else {
				const isIdentity = cardType === "IDENTITY_CARD";
				await saveCard(database, {
					id: entryId,
					name: title,
					cardType,
					cardNumber,
					expiry: isIdentity ? "" : expiry,
					cvv: isIdentity ? "" : cvv,
					pin: isIdentity ? "" : pin,
					network,
					holderName: isIdentity ? holderName : "",
					fatherName: isIdentity ? fatherName : "",
					dob: isIdentity ? dob : "",
					gender: isIdentity ? gender : "",
				});
			}
			refreshData();
			navigation.goBack();
		} catch (caughtError: unknown) {
			setError(getErrorMessage(caughtError));
		} finally {
			setIsSaving(false);
		}
	};

	const handleDelete = (targetEntryId: string): void => {
		dialog.confirm({
			title: MESSAGES.VAULT_FORM.DELETE_TITLE,
			message: MESSAGES.COMMON.IRREVERSIBLE,
			confirmLabel: MESSAGES.COMMON.DELETE,
			variant: "danger",
			onConfirm: () => {
				const processDelete = async (): Promise<void> => {
					try {
						if (kind === "PASSWORD") {
							await deletePassword(database, targetEntryId);
						} else {
							await deleteCard(database, targetEntryId);
						}
						refreshData();
						navigation.goBack();
					} catch (caughtError: unknown) {
						setError(getErrorMessage(caughtError));
					}
				};
				void processDelete();
			},
		});
	};

	const baseNetworkOptions =
		cardType === "IDENTITY_CARD"
			? financeConstants.IDENTITY_NETWORK_OPTIONS
			: financeConstants.PAYMENT_NETWORK_OPTIONS;
	const networkOptions =
		network !== "" &&
		!baseNetworkOptions.some((option) => option.value === network)
			? [...baseNetworkOptions, { label: network, value: network }]
			: baseNetworkOptions;

	return (
		<ScreenContainer>
			<GlassCard>
				<View style={styles.form}>
					<CustomText style={styles.heading}>
						{entryId ? MESSAGES.COMMON.EDIT : MESSAGES.COMMON.NEW}{" "}
						{kind.toLowerCase()}
					</CustomText>
					<TextField
						label={
							kind === "CARD"
								? MESSAGES.VAULT_FORM.CARD_NAME
								: "Title"
						}
						onChangeText={setTitle}
						placeholder={
							kind === "CARD"
								? MESSAGES.VAULT_FORM.CARD_NAME_PLACEHOLDER
								: MESSAGES.VAULT_FORM.ENTRY_TITLE
						}
						value={title}
					/>
					{kind === "PASSWORD" ? (
						<>
							<TextField
								autoCapitalize="none"
								label={MESSAGES.VAULT_FORM.USERNAME}
								onChangeText={setUsername}
								placeholder={
									MESSAGES.VAULT_FORM.USERNAME_PLACEHOLDER
								}
								value={username}
							/>
							<TextField
								autoCapitalize="none"
								isSecure
								label={MESSAGES.VAULT_FORM.PASSWORD}
								onChangeText={setPassword}
								placeholder={
									MESSAGES.VAULT_FORM.PASSWORD_PLACEHOLDER
								}
								value={password}
							/>
						</>
					) : null}
					{kind === "CARD" ? (
						<>
							<SelectField
								label={MESSAGES.VAULT_FORM.CARD_TYPE}
								onChange={(v) => setCardType(v as CardType)}
								options={[
									{
										label: MESSAGES.VAULT.DEBIT_CARD,
										value: "DEBIT_CARD",
									},
									{
										label: MESSAGES.VAULT.CREDIT_CARD,
										value: "CREDIT_CARD",
									},
									{
										label: MESSAGES.VAULT.IDENTITY_CARD,
										value: "IDENTITY_CARD",
									},
								]}
								value={cardType}
							/>
							<TextField
								keyboardType={
									cardType === "IDENTITY_CARD"
										? "default"
										: "number-pad"
								}
								label={MESSAGES.VAULT.CARD_NUMBER}
								onChangeText={
									cardType === "IDENTITY_CARD"
										? setCardNumber
										: (raw: string) =>
												setCardNumber(
													raw
														.replace(/\D/g, "")
														.slice(0, 19),
												)
								}
								placeholder={
									MESSAGES.VAULT_FORM.CARD_NUMBER_PLACEHOLDER
								}
								value={
									cardType === "IDENTITY_CARD"
										? cardNumber
										: formatCardNumberInput(cardNumber)
								}
							/>
							<SelectField
								isOptional
								label={MESSAGES.VAULT_FORM.NETWORK}
								onChange={setNetwork}
								options={networkOptions}
								placeholder={
									cardType === "IDENTITY_CARD"
										? MESSAGES.VAULT_FORM
												.NETWORK_IDENTITY_PLACEHOLDER
										: MESSAGES.VAULT_FORM
												.NETWORK_PLACEHOLDER
								}
								value={network}
							/>
							{cardType === "IDENTITY_CARD" ? (
								<>
									<TextField
										label={MESSAGES.VAULT_FORM.HOLDER_NAME}
										onChangeText={setHolderName}
										placeholder={
											MESSAGES.VAULT_FORM
												.HOLDER_NAME_PLACEHOLDER
										}
										value={holderName}
									/>
									<TextField
										label={MESSAGES.VAULT_FORM.FATHER_NAME}
										onChangeText={setFatherName}
										value={fatherName}
									/>
									<TextField
										label={
											MESSAGES.VAULT_FORM.DATE_OF_BIRTH
										}
										onChangeText={setDob}
										placeholder={
											MESSAGES.VAULT_FORM.DOB_PLACEHOLDER
										}
										value={dob}
									/>
									<TextField
										label={MESSAGES.VAULT_FORM.GENDER}
										onChangeText={setGender}
										value={gender}
									/>
								</>
							) : null}
							{cardType !== "IDENTITY_CARD" ? (
								<>
									<TextField
										keyboardType="number-pad"
										label={MESSAGES.VAULT.EXPIRY}
										onChangeText={(raw: string) =>
											setExpiry(
												formatExpiryInput(raw, expiry),
											)
										}
										placeholder={
											MESSAGES.VAULT_FORM
												.EXPIRY_PLACEHOLDER
										}
										value={expiry}
									/>
									<TextField
										isSecure
										keyboardType="number-pad"
										label={MESSAGES.COMPONENTS.CVV}
										onChangeText={setCvv}
										placeholder={MESSAGES.COMPONENTS.CVV}
										value={cvv}
									/>
									<TextField
										isSecure
										keyboardType="number-pad"
										label={MESSAGES.COMPONENTS.PIN}
										onChangeText={setPin}
										placeholder={MESSAGES.COMPONENTS.PIN}
										value={pin}
									/>
								</>
							) : null}
						</>
					) : null}

					{error ? <Notice message={error} tone="danger" /> : null}
					<AppButton
						isLoading={isSaving}
						label={MESSAGES.VAULT_FORM.SAVE_ACTION}
						onPress={() => void handleSave()}
					/>
					{entryId ? (
						<AppButton
							label={MESSAGES.VAULT_FORM.DELETE_ACTION}
							onPress={() => handleDelete(entryId)}
							variant="danger"
						/>
					) : null}
				</View>
			</GlassCard>
		</ScreenContainer>
	);
};

const { FONT_SIZE, FONT_WEIGHT, SPACING, TEXT_TRANSFORM } = styleConstants;

const themedStyles = createThemedStyles((COLORS) =>
	StyleSheet.create({
		form: {
			gap: SPACING.S16,
		},
		heading: {
			color: COLORS.text,
			fontSize: FONT_SIZE.S24,
			fontWeight: FONT_WEIGHT.BLACK,
			textTransform: TEXT_TRANSFORM.CAPITALIZE,
		},
	}),
);

export default VaultFormScreen;
