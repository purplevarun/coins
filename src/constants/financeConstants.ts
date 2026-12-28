const TRANSACTION_CLASSIFICATIONS = ["GENERAL", "INVESTMENT"] as const;
const TRANSACTION_TYPES = ["DEBIT", "CREDIT", "TRANSFER"] as const;
const CATEGORY_KINDS = ["EXPENSE", "INCOME", "REFUND"] as const;
const BUDGET_PERIODS = ["MONTHLY", "YEARLY"] as const;
const ANALYSIS_PERIODS = [
	"MONTH",
	"YEAR",
	"ALL",
	"CUSTOM",
	"FY",
	"LAST_12M",
] as const;
const RELATION_KINDS = ["SOURCE", "CATEGORY", "TRIP", "INVESTMENT"] as const;
const VAULT_KINDS = ["PASSWORD", "CARD"] as const;
const RATE_SOURCES = ["API", "MANUAL"] as const;
const NEW_RELATION_OPTION_VALUE = "__NEW__";
const DEFAULT_ANALYSIS_PERIOD = "MONTH" as const;
const DEFAULT_BUDGET_PERIOD = "MONTHLY" as const;
const DEFAULT_CATEGORY_KIND = "EXPENSE" as const;
const DEFAULT_TRANSACTION_CLASSIFICATION = "GENERAL" as const;
const DEFAULT_TRANSACTION_TYPE = "DEBIT" as const;
const ANALYSIS_PERIOD_OPTIONS = [
	{ label: "Month", value: "MONTH" },
	{ label: "Year", value: "YEAR" },
	{ label: "FY", value: "FY" },
	{ label: "Last 12M", value: "LAST_12M" },
	{ label: "All", value: "ALL" },
] as const;
const BUDGET_PERIOD_OPTIONS = [
	{ label: "Monthly", value: "MONTHLY" },
	{ label: "Yearly", value: "YEARLY" },
] as const;
const TRANSACTION_CLASSIFICATION_OPTIONS = [
	{ label: "General", value: "GENERAL" },
	{ label: "Investment", value: "INVESTMENT" },
] as const;
const GENERAL_TRANSACTION_TYPE_OPTIONS = [
	{ label: "Debit", value: "DEBIT" },
	{ label: "Credit", value: "CREDIT" },
	{ label: "Transfer", value: "TRANSFER" },
] as const;
const INVESTMENT_TRANSACTION_TYPE_OPTIONS = [
	{ label: "Debit", value: "DEBIT" },
	{ label: "Credit", value: "CREDIT" },
] as const;
const TRANSACTION_FILTER_OPTIONS = [
	{ label: "All", value: "ALL" },
	{ label: "General", value: "GENERAL" },
	{ label: "Investment", value: "INVESTMENT" },
] as const;
const CATEGORY_KIND_OPTIONS = [
	{ label: "Expense", value: "EXPENSE" },
	{ label: "Income", value: "INCOME" },
	{ label: "Refund", value: "REFUND" },
] as const;
const CATEGORY_KIND_LABELS = {
	EXPENSE: "Expense",
	INCOME: "Income",
	REFUND: "Refund",
} as const;
const SOURCE_FILTER_OPTIONS = [
	{ label: "All", value: "ALL" },
	{ label: "Validated", value: "VALIDATED" },
	{ label: "Pending", value: "PENDING_VALIDATION" },
] as const;
const PAYMENT_NETWORK_OPTIONS = [
	{ label: "Visa", value: "Visa" },
	{ label: "Mastercard", value: "Mastercard" },
	{ label: "RuPay", value: "RuPay" },
	{ label: "American Express", value: "American Express" },
	{ label: "Diners Club", value: "Diners Club" },
	{ label: "Discover", value: "Discover" },
	{ label: "UnionPay", value: "UnionPay" },
	{ label: "Maestro", value: "Maestro" },
	{ label: "JCB", value: "JCB" },
] as const;
const IDENTITY_NETWORK_OPTIONS = [
	{ label: "Aadhaar", value: "Aadhaar" },
	{ label: "PAN Card", value: "PAN Card" },
	{ label: "Driving Licence", value: "Driving Licence" },
	{ label: "Passport", value: "Passport" },
	{ label: "Vehicle Registration (RC)", value: "Vehicle Registration (RC)" },
	{ label: "UAN", value: "UAN" },
	{ label: "Voter ID", value: "Voter ID" },
] as const;
const RECURRING_FREQUENCIES = ["WEEKLY", "MONTHLY"] as const;
const RECURRING_FREQUENCY_OPTIONS = [
	{ label: "Weekly", value: "WEEKLY" },
	{ label: "Monthly", value: "MONTHLY" },
] as const;
const RECURRING_KINDS = {
	GENERAL_DEBIT: { classification: "GENERAL", type: "DEBIT" },
	GENERAL_CREDIT: { classification: "GENERAL", type: "CREDIT" },
	TRANSFER: { classification: "GENERAL", type: "TRANSFER" },
	INVESTMENT_DEBIT: { classification: "INVESTMENT", type: "DEBIT" },
	INVESTMENT_CREDIT: { classification: "INVESTMENT", type: "CREDIT" },
} as const;
const RECURRING_KIND_LABELS = {
	GENERAL_DEBIT: "Expense",
	GENERAL_CREDIT: "Income",
	TRANSFER: "Transfer",
	INVESTMENT_DEBIT: "Invest",
	INVESTMENT_CREDIT: "Redeem",
} as const;
const RECURRING_KIND_OPTIONS = [
	{ label: "Expense", value: "GENERAL_DEBIT" },
	{ label: "Income", value: "GENERAL_CREDIT" },
	{ label: "Transfer", value: "TRANSFER" },
	{ label: "Invest", value: "INVESTMENT_DEBIT" },
	{ label: "Redeem", value: "INVESTMENT_CREDIT" },
] as const;

const financeConstants = {
	ANALYSIS_PERIODS,
	ANALYSIS_PERIOD_OPTIONS,
	BUDGET_PERIODS,
	BUDGET_PERIOD_OPTIONS,
	CATEGORY_KIND_LABELS,
	CATEGORY_KIND_OPTIONS,
	CATEGORY_KINDS,
	DEFAULT_ANALYSIS_PERIOD,
	DEFAULT_BUDGET_PERIOD,
	DEFAULT_CATEGORY_KIND,
	DEFAULT_TRANSACTION_CLASSIFICATION,
	DEFAULT_TRANSACTION_TYPE,
	GENERAL_TRANSACTION_TYPE_OPTIONS,
	IDENTITY_NETWORK_OPTIONS,
	INVESTMENT_TRANSACTION_TYPE_OPTIONS,
	NEW_RELATION_OPTION_VALUE,
	PAYMENT_NETWORK_OPTIONS,
	RATE_SOURCES,
	RECURRING_FREQUENCIES,
	RECURRING_FREQUENCY_OPTIONS,
	RECURRING_KIND_LABELS,
	RECURRING_KIND_OPTIONS,
	RECURRING_KINDS,
	RELATION_KINDS,
	SOURCE_FILTER_OPTIONS,
	TRANSACTION_CLASSIFICATION_OPTIONS,
	TRANSACTION_FILTER_OPTIONS,
	TRANSACTION_CLASSIFICATIONS,
	TRANSACTION_TYPES,
	VAULT_KINDS,
};

export default financeConstants;
