import { describe, expect, it } from "vitest";

import type CardNetworkInput from "@/types/CardNetworkInput";
import { CARD_NETWORKS, detectCardNetwork } from "@/utils/cardNetwork";

const card = (overrides: Partial<CardNetworkInput> = {}): CardNetworkInput => ({
	cardNumber: "",
	cardType: "CREDIT_CARD",
	name: "",
	network: "",
	...overrides,
});

describe("detectCardNetwork", () => {
	it.each([
		{ expected: "VISA", network: "Visa" },
		{ expected: "VISA", network: "visa" },
		{ expected: "VISA", network: "VISA ELECTRON" },
		{ expected: "MASTERCARD", network: "Mastercard" },
		{ expected: "MASTERCARD", network: "master card" },
		{ expected: "MASTERCARD", network: "MasterCard" },
		{ expected: "AMEX", network: "amex" },
		{ expected: "AMEX", network: "AMEX" },
		{ expected: "AMEX", network: "American Express" },
		{ expected: "AMEX", network: "americanexpress" },
		{ expected: "RUPAY", network: "RuPay" },
		{ expected: "RUPAY", network: "rupay" },
		{ expected: "RUPAY", network: "RUPAY" },
		{ expected: "DISCOVER", network: "Discover" },
		{ expected: "DINERS", network: "Diners" },
		{ expected: "DINERS", network: "Diner's Club" },
		{ expected: "DINERS", network: "Carte Blanche" },
		{ expected: "JCB", network: "jcb" },
		{ expected: "JCB", network: "JCB" },
		{ expected: "UNIONPAY", network: "UnionPay" },
		{ expected: "UNIONPAY", network: "union pay" },
		{ expected: "MAESTRO", network: "Maestro" },
		{ expected: "MAESTRO", network: "maestro" },
	])(
		"detects $expected from network text '$network'",
		({ network, expected }) => {
			expect(detectCardNetwork(card({ network })).id).toBe(expected);
		},
	);

	it("ignores the card name when the network field is empty", () => {
		expect(detectCardNetwork(card({ name: "Personal Visa" })).id).toBe(
			"GENERIC",
		);
		expect(detectCardNetwork(card({ name: "Amex Platinum" })).id).toBe(
			"GENERIC",
		);
		expect(detectCardNetwork(card({ name: "ICICI Amazon Pay" })).id).toBe(
			"GENERIC",
		);
	});

	it.each([
		{ cardNumber: "4111 1111 1111 1111", expected: "VISA" },
		{ cardNumber: "378282246310005", expected: "AMEX" },
		{ cardNumber: "343434343434343", expected: "AMEX" },
		{ cardNumber: "5105105105105100", expected: "MASTERCARD" },
		{ cardNumber: "2221000000000000", expected: "MASTERCARD" },
		{ cardNumber: "2720999999999999", expected: "MASTERCARD" },
		{ cardNumber: "3566002020360505", expected: "JCB" },
		{ cardNumber: "30569309025904", expected: "DINERS" },
		{ cardNumber: "36700102000000", expected: "DINERS" },
		{ cardNumber: "6221260000000000", expected: "DISCOVER" },
		{ cardNumber: "6217000000000000", expected: "UNIONPAY" },
		{ cardNumber: "6011000990139424", expected: "DISCOVER" },
		{ cardNumber: "6450000000000000", expected: "DISCOVER" },
		{ cardNumber: "6075000000000000", expected: "RUPAY" },
		{ cardNumber: "6521000000000000", expected: "RUPAY" },
		{ cardNumber: "8175000000000000", expected: "RUPAY" },
		{ cardNumber: "5085000000000000", expected: "RUPAY" },
		{ cardNumber: "5018000000000000", expected: "MAESTRO" },
		{ cardNumber: "6767000000000000", expected: "MAESTRO" },
		{ cardNumber: "9999999999999999", expected: "GENERIC" },
		{ cardNumber: "", expected: "GENERIC" },
	])(
		"detects $expected from number prefix $cardNumber",
		({ cardNumber, expected }) => {
			expect(detectCardNetwork(card({ cardNumber })).id).toBe(expected);
		},
	);

	it("prefers the text nomenclature over the number prefix", () => {
		expect(
			detectCardNetwork(
				card({ cardNumber: "4111111111111111", network: "RuPay" }),
			).id,
		).toBe("RUPAY");
	});

	it.each([
		{ expected: "AADHAAR", network: "Aadhaar Card" },
		{ expected: "AADHAAR", network: "AADHAR" },
		{ expected: "AADHAAR", network: "adhar" },
		{ expected: "AADHAAR", network: "UIDAI card" },
		{ expected: "DRIVING_LICENCE", network: "Driving Licence" },
		{ expected: "DRIVING_LICENCE", network: "driving license" },
		{ expected: "DRIVING_LICENCE", network: "My DL" },
		{ expected: "PAN_CARD", network: "PAN Card" },
		{ expected: "PAN_CARD", network: "pan" },
		{ expected: "PAN_CARD", network: "Permanent Account Number" },
		{ expected: "PASSPORT", network: "Indian Passport" },
		{ expected: "VOTER_ID", network: "Voter ID" },
		{ expected: "VOTER_ID", network: "EPIC card" },
		{ expected: "VEHICLE_REGISTRATION", network: "Vehicle Registration" },
		{ expected: "VEHICLE_REGISTRATION", network: "RC" },
		{ expected: "VEHICLE_REGISTRATION", network: "Reg Card" },
		{ expected: "UAN", network: "UAN card" },
		{ expected: "UAN", network: "EPFO" },
		{ expected: "UAN", network: "provident fund" },
		{ expected: "IDENTITY", network: "Office Badge" },
	])(
		"detects $expected for identity card with network '$network'",
		({ network, expected }) => {
			expect(
				detectCardNetwork(card({ cardType: "IDENTITY_CARD", network }))
					.id,
			).toBe(expected);
		},
	);

	it("detects PAN cards from the number format", () => {
		expect(
			detectCardNetwork(
				card({
					cardNumber: "ABCDE1234F",
					cardType: "IDENTITY_CARD",
				}),
			).id,
		).toBe("PAN_CARD");
	});

	it("prefers the network field over the name for identity docs", () => {
		expect(
			detectCardNetwork(
				card({
					cardType: "IDENTITY_CARD",
					name: "Govt ID",
					network: "aadhaar",
				}),
			).id,
		).toBe("AADHAAR");
		expect(
			detectCardNetwork(
				card({ cardType: "IDENTITY_CARD", name: "aadhaar" }),
			).id,
		).toBe("IDENTITY");
	});

	it("exposes brand metadata for every network", () => {
		for (const network of Object.values(CARD_NETWORKS)) {
			expect(network.colors).toHaveLength(2);
			expect(network.accent).toBeTruthy();
		}
		expect(CARD_NETWORKS.MASTERCARD.mark).toEqual({
			colors: ["#EB001B", "#F79E1B"],
			kind: "circles",
		});
	});

	it.each([
		{
			expected: "AMAZON_ICICI",
			name: "Amazon ICICI Credit Card",
			network: "visa",
		},
		{
			expected: "SCAPIA",
			name: "Scapia CC",
			network: "visa",
		},
		{
			expected: "AXIS_AMEX",
			name: "Axis Amex CC",
			network: "amex",
		},
		{
			expected: "HDFC_ORNGE",
			name: "HDFC Orange CC",
			network: "mastercard",
		},
		{
			expected: "HDFC_ORNGE",
			name: "HDFC Swiggy Credit Card",
			network: "mastercard",
		},
		{
			cardType: "DEBIT_CARD",
			expected: "AXIS_PRESTIGE",
			name: "Axis Debit Card",
			network: "visa",
		},
		{
			cardType: "DEBIT_CARD",
			expected: "SBI_GLOBAL",
			name: "SBI Debit Card",
			network: "rupay",
		},
	])(
		"applies the $expected product theme for '$name' ($network)",
		({ cardType, expected, name, network }) => {
			expect(
				detectCardNetwork(card({ cardType, name, network })).id,
			).toBe(expected);
		},
	);

	it.each([
		{
			cardType: "CREDIT_CARD",
			expected: "VISA",
			name: "Axis Debit Card",
			network: "visa",
		},
		{
			expected: "GENERIC",
			name: "Amazon Store Card",
			network: "",
		},
		{
			expected: "AMEX",
			name: "Random Amex",
			network: "amex",
		},
		{
			expected: "VISA",
			name: "Random Visa",
			network: "visa",
		},
		{
			cardType: "DEBIT_CARD",
			expected: "RUPAY",
			name: "Random Bank",
			network: "rupay",
		},
	])(
		"keeps the $expected network theme for '$name' ($network)",
		({ cardType, expected, name, network }) => {
			expect(
				detectCardNetwork(card({ cardType, name, network })).id,
			).toBe(expected);
		},
	);
});
