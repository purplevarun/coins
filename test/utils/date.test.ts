import dateUtils from "@/utils/date";

import { describe, expect, it, vi } from "vitest";

const {
	formatDate,
	formatDateTime,
	formatMonthYear,
	getAnalysisDateRange,
	getCustomDateRange,
	getFyDateRange,
	getLast12MonthsDateRange,
	getRecentMonthsDateRange,
	shiftAnalysisAnchor,
} = dateUtils;

describe("date utils", () => {
	it.each([4, 10])(
		"reaches January history with an FY start month of %i",
		(fyStartMonth) => {
			const anchor = new Date(2026, 9, 7);
			const earliest = new Date(2026, 0, 15).getTime();
			const shifted = shiftAnalysisAnchor(
				"FY",
				anchor,
				-1,
				earliest,
				anchor.getTime(),
				fyStartMonth,
			);
			const range = getAnalysisDateRange("FY", shifted, fyStartMonth);
			expect(range.start).toBeLessThanOrEqual(earliest);
			expect(range.end).toBeGreaterThanOrEqual(earliest);
			expect(
				shiftAnalysisAnchor(
					"FY",
					shifted,
					-1,
					earliest,
					anchor.getTime(),
					fyStartMonth,
				),
			).toBe(shifted);
		},
	);

	it("allows forward FY navigation from January into a financial year with June data", () => {
		const anchor = new Date(2026, 0, 15);
		const latest = new Date(2026, 5, 15).getTime();
		const shifted = shiftAnalysisAnchor(
			"FY",
			anchor,
			1,
			undefined,
			latest,
			4,
		);
		const range = getAnalysisDateRange("FY", shifted, 4);
		expect(range.start).toBe(new Date(2026, 3, 1).getTime());
		expect(range.end).toBeGreaterThanOrEqual(latest);
		expect(
			shiftAnalysisAnchor("FY", shifted, 1, undefined, latest, 4),
		).toBe(shifted);
	});

	it("returns all-time range for ALL and CUSTOM", () => {
		const anchor = new Date("2026-08-25T10:00:00.000Z");
		expect(getAnalysisDateRange("ALL", anchor)).toEqual({
			start: 0,
			end: 8_640_000_000_000_000,
		});
		expect(getAnalysisDateRange("CUSTOM", anchor)).toEqual({
			start: 0,
			end: 8_640_000_000_000_000,
		});
	});

	it("returns FY range using start month", () => {
		const anchor = new Date("2026-05-12T00:00:00.000Z");
		const range = getFyDateRange(anchor, 4);
		expect(range.start).toBe(new Date(2026, 3, 1).getTime());
		expect(range.end).toBe(new Date(2027, 3, 1).getTime() - 1);
	});

	it("uses previous year when anchor month is before FY start month", () => {
		const anchor = new Date("2026-01-12T00:00:00.000Z");
		const range = getFyDateRange(anchor, 4);
		expect(range.start).toBe(new Date(2025, 3, 1).getTime());
		expect(range.end).toBe(new Date(2026, 3, 1).getTime() - 1);
	});

	it("returns month and year ranges", () => {
		const anchor = new Date("2026-08-25T00:00:00.000Z");
		expect(getAnalysisDateRange("MONTH", anchor)).toEqual({
			start: new Date(2026, 7, 1).getTime(),
			end: new Date(2026, 8, 1).getTime() - 1,
		});
		expect(getAnalysisDateRange("YEAR", anchor)).toEqual({
			start: new Date(2026, 0, 1).getTime(),
			end: new Date(2027, 0, 1).getTime() - 1,
		});
	});

	it("routes FY and LAST_12M through getAnalysisDateRange", () => {
		const anchor = new Date("2026-05-12T00:00:00.000Z");
		expect(getAnalysisDateRange("FY", anchor, 4)).toEqual({
			start: new Date(2026, 3, 1).getTime(),
			end: new Date(2027, 3, 1).getTime() - 1,
		});

		vi.useFakeTimers();
		vi.setSystemTime(new Date("2026-08-25T10:20:30.000Z"));
		expect(getAnalysisDateRange("LAST_12M", anchor)).toEqual({
			start: new Date(2025, 7, 26, 0, 0, 0, 0).getTime(),
			end: new Date(2026, 7, 25, 23, 59, 59, 999).getTime(),
		});
		vi.useRealTimers();
	});

	it("returns a rolling twelve month range around mocked now", () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date("2026-08-25T10:20:30.000Z"));

		const range = getLast12MonthsDateRange();
		expect(range.start).toBe(new Date(2025, 7, 26, 0, 0, 0, 0).getTime());
		expect(range.end).toBe(
			new Date(2026, 7, 25, 23, 59, 59, 999).getTime(),
		);

		vi.useRealTimers();
	});

	it("rolls the twelve month start across a year boundary", () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date(2026, 11, 31, 10, 20, 30));

		expect(getLast12MonthsDateRange().start).toBe(
			new Date(2026, 0, 1, 0, 0, 0, 0).getTime(),
		);

		vi.useRealTimers();
	});

	it("shifts month/year/fy anchors", () => {
		const anchor = new Date(2026, 7, 25);
		expect(shiftAnalysisAnchor("MONTH", anchor, -1).getMonth()).toBe(6);
		expect(shiftAnalysisAnchor("YEAR", anchor, -1).getFullYear()).toBe(
			2025,
		);
		expect(shiftAnalysisAnchor("FY", anchor, 1).getFullYear()).toBe(2027);
	});

	it("does not overflow month boundaries when shifting", () => {
		const jan31 = new Date(2026, 0, 31);
		expect(shiftAnalysisAnchor("MONTH", jan31, 1).getMonth()).toBe(1);
		const mar31 = new Date(2026, 2, 31);
		expect(shiftAnalysisAnchor("MONTH", mar31, -1).getMonth()).toBe(1);
	});

	it("does not shift for ALL and CUSTOM", () => {
		const anchor = new Date(2026, 7, 25);
		expect(shiftAnalysisAnchor("ALL", anchor, -1)).toEqual(anchor);
		expect(shiftAnalysisAnchor("CUSTOM", anchor, 1)).toEqual(anchor);
	});

	it("clamps shifts by min/max boundaries", () => {
		const anchor = new Date(2026, 7, 25);
		const minDate = new Date(2026, 7, 1).getTime();
		const maxDate = new Date(2026, 7, 31).getTime();

		// month clamp backward and forward
		expect(
			shiftAnalysisAnchor("MONTH", anchor, -1, minDate, maxDate),
		).toEqual(anchor);
		expect(
			shiftAnalysisAnchor("MONTH", anchor, 1, minDate, maxDate),
		).toEqual(anchor);

		// year/fy clamp backward and forward
		expect(
			shiftAnalysisAnchor("YEAR", anchor, -1, minDate, maxDate),
		).toEqual(anchor);
		expect(
			shiftAnalysisAnchor("YEAR", anchor, 1, minDate, maxDate),
		).toEqual(anchor);
		expect(shiftAnalysisAnchor("FY", anchor, -1, minDate, maxDate)).toEqual(
			anchor,
		);
		expect(shiftAnalysisAnchor("FY", anchor, 1, minDate, maxDate)).toEqual(
			anchor,
		);
	});

	it("allows YEAR and FY shifts when within min/max bounds", () => {
		const anchor = new Date(2026, 7, 25);
		const minDate = new Date(2020, 0, 1).getTime();
		const maxDate = new Date(2030, 11, 31).getTime();

		expect(
			shiftAnalysisAnchor("YEAR", anchor, -1, minDate, undefined),
		).toEqual(new Date(2025, 7, 1));
		expect(
			shiftAnalysisAnchor("FY", anchor, -1, minDate, undefined),
		).toEqual(new Date(2025, 7, 1));

		expect(
			shiftAnalysisAnchor("YEAR", anchor, 1, undefined, maxDate),
		).toEqual(new Date(2027, 7, 1));
		expect(
			shiftAnalysisAnchor("FY", anchor, 1, undefined, maxDate),
		).toEqual(new Date(2027, 7, 1));
	});

	it("normalizes custom ranges and formats output", () => {
		const startAt = new Date(2026, 7, 30, 22, 12, 5, 11).getTime();
		const endAt = new Date(2026, 7, 20, 2, 1, 1, 1).getTime();
		const range = getCustomDateRange(startAt, endAt);

		expect(range.start).toBe(new Date(2026, 7, 20, 0, 0, 0, 0).getTime());
		expect(range.end).toBe(
			new Date(2026, 7, 30, 23, 59, 59, 999).getTime(),
		);

		expect(formatDate(range.start)).toContain("2026");
		expect(formatDateTime(range.end)).toContain("2026");
	});

	it("covers whole calendar months ending with the anchor's month", () => {
		expect(getRecentMonthsDateRange(new Date(2026, 11, 15, 10), 3)).toEqual(
			{
				start: new Date(2026, 9, 1).getTime(),
				end: new Date(2026, 11, 31, 23, 59, 59, 999).getTime(),
			},
		);
		expect(getRecentMonthsDateRange(new Date(2027, 0, 10), 3)).toEqual({
			start: new Date(2026, 10, 1).getTime(),
			end: new Date(2027, 0, 31, 23, 59, 59, 999).getTime(),
		});
		expect(getRecentMonthsDateRange(new Date(2026, 1, 28), 1)).toEqual(
			getAnalysisDateRange("MONTH", new Date(2026, 1, 28)),
		);
	});

	it("formats a date as its month and year", () => {
		expect(formatMonthYear(new Date(2026, 11, 15))).toBe("December 2026");
		expect(formatMonthYear(new Date(2027, 0, 1))).toBe("January 2027");
	});
});
