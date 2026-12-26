import type TestAsyncFunction from "@test/types/TestAsyncFunction";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
	deleteContentRow: vi.fn<TestAsyncFunction>().mockResolvedValue(undefined),
	getCardRow: vi.fn<TestAsyncFunction>().mockResolvedValue(null),
	getCardRows: vi.fn<TestAsyncFunction>().mockResolvedValue([]),
	upsertCardDetailsRow: vi
		.fn<TestAsyncFunction>()
		.mockResolvedValue(undefined),
	upsertCardRow: vi.fn<TestAsyncFunction>().mockResolvedValue(undefined),
	createId: vi.fn(() => "card-id"),
}));

vi.mock("@/repositories/contentRepository", () => ({
	default: {
		deleteContentRow: mocks.deleteContentRow,
		getCardRow: mocks.getCardRow,
		getCardRows: mocks.getCardRows,
		upsertCardDetailsRow: mocks.upsertCardDetailsRow,
		upsertCardRow: mocks.upsertCardRow,
	},
}));

vi.mock("@/utils/id", () => ({
	default: mocks.createId,
}));

import cardService from "@/services/cardService";

const database = {} as any;

describe("cardService", () => {
	beforeEach(() => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date("2026-08-25T12:00:00.000Z"));
		Object.values(mocks).forEach((mockFn) => mockFn.mockClear());
	});

	it("loads cards and handles missing records", async () => {
		mocks.getCardRows.mockResolvedValueOnce([{ id: "c1", name: "A" }]);
		mocks.getCardRow.mockResolvedValueOnce({
			id: "c2",
			name: "B",
		});
		expect(await cardService.getCards(database)).toEqual([
			{ id: "c1", name: "A" },
		]);
		expect(await cardService.getCard(database, "c2")).toEqual({
			id: "c2",
			name: "B",
		});
		mocks.getCardRow.mockResolvedValueOnce(null);
		expect(await cardService.getCard(database, "missing")).toBeNull();
	});

	it("validates required fields", async () => {
		await expect(
			cardService.saveCard(database, {
				name: "   ",
				cardType: "CREDIT_CARD",
				cardNumber: "1234",
				expiry: "12/29",
				cvv: "111",
				pin: "0000",
				network: "VISA",
				holderName: "",
				fatherName: "",
				dob: "",
				gender: "",
			}),
		).rejects.toMatchObject({ code: "CARD_FIELDS_REQUIRED" });

		await expect(
			cardService.saveCard(database, {
				name: "Card",
				cardType: "CREDIT_CARD",
				cardNumber: "   ",
				expiry: "12/29",
				cvv: "111",
				pin: "0000",
				network: "VISA",
				holderName: "",
				fatherName: "",
				dob: "",
				gender: "",
			}),
		).rejects.toMatchObject({ code: "CARD_FIELDS_REQUIRED" });
	});

	it("creates new card with normalized strings", async () => {
		const id = await cardService.saveCard(database, {
			name: "  Personal  ",
			cardType: "DEBIT_CARD",
			cardNumber: " 1234 ",
			expiry: " 12/29 ",
			cvv: " 111 ",
			pin: " 0000 ",
			network: " VISA ",
			holderName: " ",
			fatherName: "",
			dob: "",
			gender: "",
		});

		expect(id).toBe("card-id");
		expect(mocks.upsertCardRow).toHaveBeenCalledWith(
			database,
			expect.objectContaining({
				id: "card-id",
				name: "Personal",
				cardType: "DEBIT_CARD",
				cardNumber: "1234",
				expiry: "12/29",
				cvv: "111",
				pin: "0000",
				network: "VISA",
				createdAt: new Date("2026-08-25T12:00:00.000Z").getTime(),
			}),
		);
		expect(mocks.upsertCardDetailsRow).toHaveBeenCalledWith(database, {
			cardId: "card-id",
			holderName: "",
			fatherName: "",
			dob: "",
			gender: "",
		});
	});

	it("saves trimmed identity detail fields", async () => {
		await cardService.saveCard(database, {
			name: "Aadhaar",
			cardType: "IDENTITY_CARD",
			cardNumber: "5526 3584 7745",
			expiry: "",
			cvv: "",
			pin: "",
			network: "Aadhaar",
			holderName: " Varun Kedia ",
			fatherName: " Sanjeev Kedia ",
			dob: " 24/08/2000 ",
			gender: " Male ",
		});

		expect(mocks.upsertCardDetailsRow).toHaveBeenCalledWith(database, {
			cardId: "card-id",
			holderName: "Varun Kedia",
			fatherName: "Sanjeev Kedia",
			dob: "24/08/2000",
			gender: "Male",
		});
	});

	it("updates existing card preserving createdAt", async () => {
		mocks.getCardRow.mockResolvedValueOnce({
			id: "c1",
			createdAt: 123,
		});

		const id = await cardService.saveCard(database, {
			id: "c1",
			name: "  Updated  ",
			cardType: "CREDIT_CARD",
			cardNumber: " 4321 ",
			expiry: " 01/30 ",
			cvv: " 222 ",
			pin: " 9999 ",
			network: " MC ",
			holderName: "",
			fatherName: "",
			dob: "",
			gender: "",
		});

		expect(id).toBe("c1");
		expect(mocks.upsertCardRow).toHaveBeenCalledWith(
			database,
			expect.objectContaining({
				id: "c1",
				createdAt: 123,
			}),
		);
	});

	it("deletes via content repository", async () => {
		await cardService.deleteCard(database, "c1");
		expect(mocks.deleteContentRow).toHaveBeenCalledWith(
			database,
			"cards",
			"c1",
		);
	});
});
