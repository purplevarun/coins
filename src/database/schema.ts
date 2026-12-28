const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS sources (
	id TEXT,
	name TEXT,
	currency_code TEXT,
	archived INTEGER,
	validated_at INTEGER,
	created_at INTEGER,
	updated_at INTEGER
);

CREATE TABLE IF NOT EXISTS categories (
	id TEXT,
	name TEXT,
	kind TEXT,
	trip_agnostic INTEGER,
	archived INTEGER,
	created_at INTEGER,
	updated_at INTEGER
);

CREATE TABLE IF NOT EXISTS trips (
	id TEXT,
	name TEXT,
	trip_type_id TEXT,
	archived INTEGER,
	created_at INTEGER,
	updated_at INTEGER
);

CREATE TABLE IF NOT EXISTS investment_types (
	id TEXT,
	name TEXT,
	created_at INTEGER,
	updated_at INTEGER
);

CREATE TABLE IF NOT EXISTS investments (
	id TEXT,
	name TEXT,
	investment_type_id TEXT,
	platform_id TEXT,
	archived INTEGER,
	created_at INTEGER,
	updated_at INTEGER
);

CREATE TABLE IF NOT EXISTS investment_platforms (
	id TEXT,
	name TEXT,
	archived INTEGER,
	created_at INTEGER,
	updated_at INTEGER
);

CREATE TABLE IF NOT EXISTS trip_types (
	id TEXT,
	name TEXT,
	created_at INTEGER,
	updated_at INTEGER
);

CREATE TABLE IF NOT EXISTS sectors (
	id TEXT,
	name TEXT,
	created_at INTEGER,
	updated_at INTEGER
);

CREATE TABLE IF NOT EXISTS sector_categories (
	sector_id TEXT,
	category_id TEXT,
	created_at INTEGER,
	updated_at INTEGER
);

CREATE TABLE IF NOT EXISTS transactions (
	id TEXT,
	classification TEXT,
	type TEXT,
	is_applicable INTEGER,
	amount TEXT,
	to_amount TEXT,
	trip_id TEXT,
	reason TEXT,
	transaction_at INTEGER,
	created_at INTEGER,
	updated_at INTEGER
);

CREATE TABLE IF NOT EXISTS transaction_items (
	id TEXT,
	transaction_id TEXT,
	category_id TEXT,
	investment_id TEXT,
	source_id TEXT,
	destination_source_id TEXT,
	amount TEXT,
	to_amount TEXT,
	position INTEGER,
	created_at INTEGER,
	updated_at INTEGER
);

CREATE TABLE IF NOT EXISTS budgets (
	id TEXT,
	category_id TEXT,
	amount TEXT,
	period TEXT,
	created_at INTEGER,
	updated_at INTEGER
);

CREATE TABLE IF NOT EXISTS exchange_rates (
	currency_code TEXT,
	rate_to_inr TEXT,
	source TEXT,
	fetched_at INTEGER,
	updated_at INTEGER
);

CREATE TABLE IF NOT EXISTS passwords (
	id TEXT,
	title TEXT,
	username TEXT,
	password TEXT,
	created_at INTEGER,
	updated_at INTEGER
);

CREATE TABLE IF NOT EXISTS cards (
	id TEXT,
	name TEXT,
	card_number TEXT,
	card_type TEXT,
	expiry TEXT,
	cvv TEXT,
	pin TEXT,
	network TEXT,
	created_at INTEGER,
	updated_at INTEGER
);

CREATE TABLE IF NOT EXISTS card_details (
	card_id TEXT,
	holder_name TEXT,
	father_name TEXT,
	dob TEXT,
	gender TEXT
);

CREATE TABLE IF NOT EXISTS recurring_rules (
	id TEXT,
	classification TEXT,
	type TEXT,
	amount TEXT,
	to_amount TEXT,
	source_id TEXT,
	destination_source_id TEXT,
	category_id TEXT,
	investment_id TEXT,
	frequency TEXT,
	due_day INTEGER,
	next_due INTEGER,
	reason TEXT,
	created_at INTEGER,
	updated_at INTEGER
);

CREATE TABLE IF NOT EXISTS recurring_runs (
	id TEXT,
	recurring_id TEXT,
	transaction_id TEXT,
	scheduled_at INTEGER,
	created_at INTEGER,
	updated_at INTEGER
);

CREATE TABLE IF NOT EXISTS settings (
	key TEXT,
	value TEXT,
	updated_at INTEGER
);

CREATE INDEX IF NOT EXISTS idx_transactions_date
	ON transactions(transaction_at DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_created
	ON transactions(created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_trip
	ON transactions(trip_id);
CREATE INDEX IF NOT EXISTS idx_investments_type
	ON investments(investment_type_id);
CREATE INDEX IF NOT EXISTS idx_investments_platform
	ON investments(platform_id);
CREATE INDEX IF NOT EXISTS idx_transaction_items_transaction
	ON transaction_items(transaction_id);
CREATE INDEX IF NOT EXISTS idx_transaction_items_category
	ON transaction_items(category_id);
CREATE INDEX IF NOT EXISTS idx_transaction_items_investment
	ON transaction_items(investment_id);
CREATE INDEX IF NOT EXISTS idx_transaction_items_source
	ON transaction_items(source_id);
CREATE INDEX IF NOT EXISTS idx_transaction_items_destination
	ON transaction_items(destination_source_id);
CREATE INDEX IF NOT EXISTS idx_sector_categories_sector
	ON sector_categories(sector_id);
CREATE INDEX IF NOT EXISTS idx_sector_categories_category
	ON sector_categories(category_id);
CREATE INDEX IF NOT EXISTS idx_recurring_rules_due
	ON recurring_rules(next_due);
CREATE INDEX IF NOT EXISTS idx_recurring_runs_recurring
	ON recurring_runs(recurring_id);
CREATE INDEX IF NOT EXISTS idx_recurring_runs_transaction
	ON recurring_runs(transaction_id);
`;

export default SCHEMA_SQL;
