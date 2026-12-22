import type CardNetwork from "@/types/CardNetwork";
import type CardNetworkId from "@/types/CardNetworkId";
import type CardNetworkInput from "@/types/CardNetworkInput";

const CARD_NETWORKS: Record<CardNetworkId, CardNetwork> = {
	AADHAAR: {
		accent: "#D9500F",
		colors: ["#FBF3E3", "#F0DFC0"],
		footerText: "मेरा आधार, मेरी पहचान",
		header: "Government of India",
		headerColor: "#1A7A3C",
		id: "AADHAAR",
		label: "AADHAAR",
		light: true,
		numberCenter: true,
		topStripe: ["#FF9933", "#FFFFFF", "#138808"],
	},
	AMEX: {
		accent: "#1A1A1A",
		colors: ["#F4F5F7", "#C9CDD4"],
		header: "AMERICAN EXPRESS",
		headerCenter: true,
		headerColor: "#1A1A1A",
		centerEmblem: true,
		frame: true,
		numberRight: true,
		id: "AMEX",
		label: "AMEX",
		light: true,
		mark: { kind: "amex" },
	},
	DINERS: {
		accent: "#FFFFFF",
		colors: ["#0B4C8C", "#062A50"],
		id: "DINERS",
		label: "Diners Club",
		mark: { kind: "diners" },
	},
	DRIVING_LICENCE: {
		accent: "#37474F",
		colors: ["#FCFCFC", "#E4E9EF"],
		header: "INDIAN UNION DRIVING LICENCE",
		headerLabel: "",
		id: "DRIVING_LICENCE",
		label: "DRIVING LICENCE",
		light: true,
	},
	DISCOVER: {
		accent: "#F48120",
		colors: ["#2E2E2E", "#141414"],
		id: "DISCOVER",
		label: "DISCOVER",
		mark: { kind: "disc", color: "#F48120" },
	},
	GENERIC: {
		accent: "#CFCFCF",
		colors: ["#2C2C34", "#16161C"],
		id: "GENERIC",
		label: "",
	},
	IDENTITY: {
		accent: "#A882FF",
		colors: ["#332C4A", "#1A1626"],
		id: "IDENTITY",
		label: "IDENTITY",
		mark: { kind: "badge" },
	},
	JCB: {
		accent: "#FFFFFF",
		colors: ["#16337A", "#0B1B44"],
		id: "JCB",
		label: "JCB",
		mark: { kind: "stripes", colors: ["#D1272E", "#1B5FAB", "#1F8A44"] },
	},
	MAESTRO: {
		accent: "#FFFFFF",
		colors: ["#1C2530", "#0B1016"],
		id: "MAESTRO",
		label: "maestro",
		mark: { kind: "circles", colors: ["#009DDF", "#EB001B"] },
	},
	MASTERCARD: {
		accent: "#FFFFFF",
		colors: ["#23272F", "#0D0F13"],
		id: "MASTERCARD",
		label: "mastercard",
		mark: { kind: "circles", colors: ["#EB001B", "#F79E1B"] },
	},
	PAN_CARD: {
		accent: "#24408F",
		colors: ["#C9D5F4", "#A5B6E4"],
		header: "INCOME TAX DEPARTMENT",
		headerLabel: "",
		headerRight: "GOVT. OF INDIA",
		numberColor: "#1B3B8F",
		subHeader: "Permanent Account Number Card",
		id: "PAN_CARD",
		label: "PAN CARD",
		light: true,
	},
	PASSPORT: {
		accent: "#8FA8E8",
		colors: ["#28385E", "#0E1526"],
		id: "PASSPORT",
		label: "PASSPORT",
	},
	RUPAY: {
		accent: "#FFFFFF",
		colors: ["#0B2740", "#051423"],
		id: "RUPAY",
		label: "RuPay",
		mark: { kind: "rupay" },
	},
	UAN: {
		accent: "#1B5EAB",
		colors: ["#FBFCFE", "#DCE7F5"],
		header: "EPFO",
		headerLabel: "",
		id: "UAN",
		label: "UAN",
		light: true,
		subHeader: "Universal Account Number",
	},
	UNIONPAY: {
		accent: "#FFFFFF",
		colors: ["#123F7B", "#0A2247"],
		id: "UNIONPAY",
		label: "UnionPay",
		mark: { kind: "stripes", colors: ["#E21836", "#00447C", "#007B84"] },
	},
	VEHICLE_REGISTRATION: {
		accent: "#1F4E8C",
		colors: ["#FCFCFC", "#E4E9EF"],
		header: "VEHICLE REGISTRATION",
		headerLabel: "",
		id: "VEHICLE_REGISTRATION",
		label: "RC",
		light: true,
	},
	VISA: {
		accent: "#FFFFFF",
		colors: ["#1A1F71", "#1434A4"],
		id: "VISA",
		label: "VISA",
		mark: { kind: "visa" },
	},
	VOTER_ID: {
		accent: "#7A1F2B",
		colors: ["#F7F2E2", "#E7DBC0"],
		footerText: "e-Electors Photo Identity Card",
		header: "ELECTION COMMISSION OF INDIA",
		headerColor: "#1A1A1A",
		headerLabel: "",
		id: "VOTER_ID",
		label: "VOTER ID",
		light: true,
		mark: {
			kind: "stripes",
			colors: ["#FF9933", "#FFFFFF", "#138808"],
		},
	},
};

const NETWORK_TEXT_PATTERNS: readonly (readonly [RegExp, CardNetworkId])[] = [
	[/american\s*express|\bamex\b/i, "AMEX"],
	[/master\s*card/i, "MASTERCARD"],
	[/rupay/i, "RUPAY"],
	[/\bvisa\b/i, "VISA"],
	[/diners|diner'?s\s*club|carte\s*blanche/i, "DINERS"],
	[/discover/i, "DISCOVER"],
	[/union\s*pay|\bcup\b/i, "UNIONPAY"],
	[/maestro/i, "MAESTRO"],
	[/\bjcb\b/i, "JCB"],
];

const ID_DOC_TEXT_PATTERNS: readonly (readonly [RegExp, CardNetworkId])[] = [
	[/aadhaar|aadhar|adhar|uidai/i, "AADHAAR"],
	[/driv(?:ing|er)?\s*licen[cs]e|licen[cs]e|\bdl\b/i, "DRIVING_LICENCE"],
	[/pan\s*card|\bpan\b|permanent\s*account/i, "PAN_CARD"],
	[/passport/i, "PASSPORT"],
	[/vehicle|\brc\b|reg(?:istration)?\s*card/i, "VEHICLE_REGISTRATION"],
	[/\buan\b|epfo|provident/i, "UAN"],
	[/voter|epic/i, "VOTER_ID"],
];

const matchIdDocNumber = (raw: string): CardNetworkId | null =>
	/^[A-Za-z]{5}\d{4}[A-Za-z]$/.test(raw.trim()) ? "PAN_CARD" : null;

const detectIdDocument = (card: CardNetworkInput): CardNetwork => {
	for (const [pattern, id] of ID_DOC_TEXT_PATTERNS) {
		if (pattern.test(card.network)) return CARD_NETWORKS[id];
	}
	const numberMatch = matchIdDocNumber(card.cardNumber);
	if (numberMatch) return CARD_NETWORKS[numberMatch];
	return CARD_NETWORKS.IDENTITY;
};

const matchNumber = (digits: string): CardNetworkId | null => {
	if (/^3[47]/.test(digits)) return "AMEX";
	if (digits.startsWith("4")) return "VISA";
	if (/^5[1-5]/.test(digits)) return "MASTERCARD";
	const prefix4 = Number(digits.slice(0, 4));
	if (prefix4 >= 2221 && prefix4 <= 2720) return "MASTERCARD";
	if (/^35(2[89]|[3-8]\d)/.test(digits)) return "JCB";
	if (/^3(0[0-5]|[689])/.test(digits)) return "DINERS";
	if (
		/^6011|^64[4-9]|^622(12[6-9]|1[3-9]\d|[2-8]\d\d|9([01]\d|2[0-5]))/.test(
			digits,
		)
	)
		return "DISCOVER";
	if (digits.startsWith("62")) return "UNIONPAY";
	if (/^60|^65|^8[1-9]|^508/.test(digits)) return "RUPAY";
	if (/^5[06-9]|^6/.test(digits)) return "MAESTRO";
	return null;
};

const detectCardNetwork = (card: CardNetworkInput): CardNetwork => {
	if (card.cardType === "IDENTITY_CARD") return detectIdDocument(card);
	for (const [pattern, id] of NETWORK_TEXT_PATTERNS) {
		if (pattern.test(card.network)) return CARD_NETWORKS[id];
	}
	const numberMatch = matchNumber(card.cardNumber.replace(/\D/g, ""));
	if (numberMatch) return CARD_NETWORKS[numberMatch];
	return CARD_NETWORKS.GENERIC;
};

export { CARD_NETWORKS, detectCardNetwork };
export default detectCardNetwork;
