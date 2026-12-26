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
