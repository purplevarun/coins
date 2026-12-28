import SCHEMA_SQL from "@/database/schema";

import { describe, expect, it } from "vitest";

describe("schema", () => {
	it("adds an idempotent creation-time index for transaction paging", () => {
		expect(SCHEMA_SQL).toContain(
			"CREATE INDEX IF NOT EXISTS idx_transactions_created\n\tON transactions(created_at DESC, id DESC);",
		);
	});

	it("indexes every transaction item lookup column", () => {
		for (const [name, column] of [
			["transaction", "transaction_id"],
			["category", "category_id"],
			["investment", "investment_id"],
			["source", "source_id"],
			["destination", "destination_source_id"],
		]) {
			expect(SCHEMA_SQL).toContain(
				`CREATE INDEX IF NOT EXISTS idx_transaction_items_${name}\n\tON transaction_items(${column});`,
			);
		}
	});

	it("stores recurring rules and their run history", () => {
		expect(SCHEMA_SQL).toContain(
			"CREATE TABLE IF NOT EXISTS recurring_rules",
		);
		expect(SCHEMA_SQL).toContain(
			"CREATE TABLE IF NOT EXISTS recurring_runs",
		);
		expect(SCHEMA_SQL).toContain("frequency TEXT");
		expect(SCHEMA_SQL).toContain("next_due INTEGER");
		expect(SCHEMA_SQL).toContain("scheduled_at INTEGER");
	});

	it("indexes recurring lookups", () => {
		expect(SCHEMA_SQL).toContain(
			"CREATE INDEX IF NOT EXISTS idx_recurring_rules_due\n\tON recurring_rules(next_due);",
		);
		expect(SCHEMA_SQL).toContain(
			"CREATE INDEX IF NOT EXISTS idx_recurring_runs_recurring\n\tON recurring_runs(recurring_id);",
		);
		expect(SCHEMA_SQL).toContain(
			"CREATE INDEX IF NOT EXISTS idx_recurring_runs_transaction\n\tON recurring_runs(transaction_id);",
		);
	});

	it("contains core tables without database constraints", () => {
		expect(SCHEMA_SQL).toContain("CREATE TABLE IF NOT EXISTS sources");
		expect(SCHEMA_SQL).toContain("CREATE TABLE IF NOT EXISTS transactions");
		expect(SCHEMA_SQL).toContain("CREATE TABLE IF NOT EXISTS card_details");
		expect(SCHEMA_SQL).not.toContain("notifications");
		expect(SCHEMA_SQL).not.toContain("attachments");
		expect(SCHEMA_SQL).not.toMatch(
			/\b(CHECK|FOREIGN KEY|REFERENCES|PRIMARY KEY|UNIQUE|NOT NULL|DEFAULT|ON CONFLICT)\b/,
		);
		expect(SCHEMA_SQL).not.toContain("PRAGMA");
	});
});
