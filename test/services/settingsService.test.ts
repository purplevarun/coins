import themeConstants from "@/constants/themeConstants";
import type TestAsyncFunction from "@test/types/TestAsyncFunction";
import type { SQLiteDatabase } from "expo-sqlite";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
	getSettingRow: vi.fn<() => Promise<string | null>>(async () => null),
	upsertSettingRow: vi.fn<TestAsyncFunction>().mockResolvedValue(undefined),
}));

vi.mock("@/repositories/settingsRepository", () => ({
	default: {
		getSettingRow: mocks.getSettingRow,
		upsertSettingRow: mocks.upsertSettingRow,
	},
}));

import settingsService from "@/services/settingsService";

const database = {} as unknown as SQLiteDatabase;
const sourceId = "2e78d253-f5f0-4c4b-adfa-891a39a3f91a";

describe("settingsService", () => {
	beforeEach(() => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date("2026-08-25T12:00:00.000Z"));
		mocks.getSettingRow.mockClear();
		mocks.upsertSettingRow.mockClear();
	});

	it.each(themeConstants.THEME_OPTIONS)(
		"reads the saved $label theme without rewriting it",
		async ({ value }) => {
			mocks.getSettingRow.mockResolvedValueOnce(value);
			expect(await settingsService.getThemeId(database)).toBe(value);
			expect(mocks.getSettingRow).toHaveBeenCalledWith(
				database,
				themeConstants.THEME_SETTING_KEY,
			);
			expect(mocks.upsertSettingRow).not.toHaveBeenCalled();
		},
	);

	it.each([
		null,
		"",
		"unknown-theme",
		"midnight-amethyst",
		"graphite-mint",
		"paper-cobalt",
		"carbon-ice",
		"obsidian-amber",
	])(
		"persists Obsidian for a missing, invalid, or retired theme %s",
		async (value) => {
			mocks.getSettingRow.mockResolvedValueOnce(value);
			expect(await settingsService.getThemeId(database)).toBe(
				themeConstants.DEFAULT_THEME_ID,
			);
			expect(mocks.upsertSettingRow).toHaveBeenCalledWith(
				database,
				themeConstants.THEME_SETTING_KEY,
				themeConstants.DEFAULT_THEME_ID,
				Date.now(),
			);
		},
	);

	it.each(themeConstants.THEME_OPTIONS)(
		"persists the $label theme selection",
		async ({ value }) => {
			await settingsService.updateThemeId(database, value);
			expect(mocks.upsertSettingRow).toHaveBeenCalledWith(
				database,
				themeConstants.THEME_SETTING_KEY,
				value,
				Date.now(),
			);
		},
	);

	it("propagates theme read and write failures", async () => {
		mocks.getSettingRow.mockRejectedValueOnce(new Error("read failed"));
		await expect(settingsService.getThemeId(database)).rejects.toThrow(
			"read failed",
		);
		mocks.getSettingRow.mockResolvedValueOnce(null);
		mocks.upsertSettingRow.mockRejectedValueOnce(new Error("write failed"));
		await expect(settingsService.getThemeId(database)).rejects.toThrow(
			"write failed",
		);
	});

	it("returns native currency default true and parses stored values", async () => {
		mocks.getSettingRow.mockResolvedValueOnce(null);
		expect(await settingsService.getNativeCurrencyDisplay(database)).toBe(
			true,
		);

		mocks.getSettingRow.mockResolvedValueOnce("true");
		expect(await settingsService.getNativeCurrencyDisplay(database)).toBe(
			true,
		);

		mocks.getSettingRow.mockResolvedValueOnce("false");
		expect(await settingsService.getNativeCurrencyDisplay(database)).toBe(
			false,
		);
	});

	it("updates native currency display", async () => {
		await settingsService.updateNativeCurrencyDisplay(database, false);
		expect(mocks.upsertSettingRow).toHaveBeenCalledWith(
			database,
			"native_currency_display",
			"false",
			new Date("2026-08-25T12:00:00.000Z").getTime(),
		);
	});

	it("returns fy month default and parses values", async () => {
		mocks.getSettingRow.mockResolvedValueOnce(null);
		expect(await settingsService.getFyStartMonth(database)).toBe(4);

		mocks.getSettingRow.mockResolvedValueOnce("7");
		expect(await settingsService.getFyStartMonth(database)).toBe(7);

		mocks.getSettingRow.mockResolvedValueOnce("abc");
		expect(await settingsService.getFyStartMonth(database)).toBe(4);
	});

	it("updates fy month", async () => {
		await settingsService.updateFyStartMonth(database, 9);
		expect(mocks.upsertSettingRow).toHaveBeenCalledWith(
			database,
			"fy_start_month",
			"9",
			new Date("2026-08-25T12:00:00.000Z").getTime(),
		);
	});

	it.each([
		{ stored: null, expected: null },
		{ stored: "", expected: null },
		{ stored: sourceId, expected: sourceId },
	])(
		"reads the default source from $stored",
		async ({ stored, expected }) => {
			mocks.getSettingRow.mockResolvedValueOnce(stored);
			expect(await settingsService.getDefaultSourceId(database)).toBe(
				expected,
			);
			expect(mocks.getSettingRow).toHaveBeenCalledWith(
				database,
				"default_source_id",
			);
		},
	);

	it.each([
		{ value: sourceId, stored: sourceId },
		{ value: null, stored: "" },
	])("persists default source $value", async ({ value, stored }) => {
		await settingsService.updateDefaultSourceId(database, value);
		expect(mocks.upsertSettingRow).toHaveBeenCalledWith(
			database,
			"default_source_id",
			stored,
			new Date("2026-08-25T12:00:00.000Z").getTime(),
		);
	});

	it.each([
		{ stored: null, expected: null },
		{ stored: "abc", expected: null },
		{ stored: "1764316800000", expected: 1764316800000 },
	])(
		"reads the last backup timestamp from $stored",
		async ({ stored, expected }) => {
			mocks.getSettingRow.mockResolvedValueOnce(stored);
			expect(await settingsService.getLastBackupAt(database)).toBe(
				expected,
			);
			expect(mocks.getSettingRow).toHaveBeenCalledWith(
				database,
				"last_backup_export_at",
			);
		},
	);

	it("updates the last backup timestamp", async () => {
		await settingsService.updateLastBackupAt(database, 1764316800000);
		expect(mocks.upsertSettingRow).toHaveBeenCalledWith(
			database,
			"last_backup_export_at",
			"1764316800000",
			new Date("2026-08-25T12:00:00.000Z").getTime(),
		);
	});

	it("gets and updates default trip id", async () => {
		mocks.getSettingRow.mockResolvedValueOnce(null);
		expect(await settingsService.getDefaultTripId(database)).toBeNull();

		mocks.getSettingRow.mockResolvedValueOnce("trip1");
		expect(await settingsService.getDefaultTripId(database)).toBe("trip1");

		mocks.getSettingRow.mockResolvedValueOnce("");
		expect(await settingsService.getDefaultTripId(database)).toBeNull();

		await settingsService.updateDefaultTripId(database, "trip2");
		expect(mocks.upsertSettingRow).toHaveBeenCalledWith(
			database,
			"default_trip_id",
			"trip2",
			new Date("2026-08-25T12:00:00.000Z").getTime(),
		);

		await settingsService.updateDefaultTripId(database, null);
		expect(mocks.upsertSettingRow).toHaveBeenCalledWith(
			database,
			"default_trip_id",
			"",
			expect.any(Number),
		);
	});
});
