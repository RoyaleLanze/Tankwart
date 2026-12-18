import {
  decimalSeparator,
  formatApproxKm,
  formatApproxKmParts,
  formatApproxKmSpoken,
  formatConsumption,
  formatConsumptionParts,
  formatConsumptionSpoken,
  formatCostPerKm,
  formatCostPerKmSpoken,
  formatEuroSpoken,
  formatDate,
  formatDateNumeric,
  formatDayShort,
  formatDayShortParts,
  formatDateSpoken,
  formatDayWithYearIfOld,
  formatDistance,
  formatDistanceSpoken,
  formatEuro,
  formatEuroParts,
  formatFetchedAt,
  formatKm,
  formatKmParts,
  formatLiters,
  formatKmSpoken,
  formatLitersSpoken,
  formatMonth,
  formatMonthKey,
  formatMonthNarrow,
  formatMonthShort,
  formatCentsValue,
  formatPricePerLiter,
  formatPricePerLiterSpoken,
  formatPricePerLiterText,
  formatPricePerLiterTextParts,
  joinDetails,
  joinSpoken,
  speakNoValue,
  toSpokenText,
} from "./format";
import { readable } from "./readableText";

describe("number formats", () => {
  it.each([
    [18_240, "182,40 €"],
    [0, "0,00 €"],
    [5, "0,05 €"],
    [123_456_7, "12.345,67 €"],
    [-1_250, "-12,50 €"],
  ])("formatEuro(%i) = %s", (cents, expected) => {
    expect(readable(formatEuro(cents))).toBe(expected);
  });

  it.each([
    [0, "0 m"],
    [0.49, "0 m"],
    [0.5, "1 m"],
    [850, "850 m"],
    [999.4, "999 m"],
    [999.49, "999 m"],
    [999.5, "1,0 km"],
    [999.6, "1,0 km"],
    [1_000, "1,0 km"],
    [1_049, "1,0 km"],
    [1_050, "1,1 km"],
    [1_240, "1,2 km"],
    [9_949, "9,9 km"],
    [9_950, "10,0 km"],
    [9_999.95, "10,0 km"],
    [12_340, "12,3 km"],
    [1_234_567, "1.234,6 km"],
  ])("formatDistance(%f) = %s", (meters, expected) => {
    expect(readable(formatDistance(meters))).toBe(expected);
  });

  it.each([
    [0, "0 Meter"],
    [850, "850 Meter"],
    [999.6, "1,0 Kilometer"],
    [1_240, "1,2 Kilometer"],
    [4_940, "4,9 Kilometer"],
  ])("formatDistanceSpoken(%f) = %s", (meters, expected) => {
    expect(formatDistanceSpoken(meters)).toBe(expected);
  });

  it.each([-5, Number.NaN, Number.POSITIVE_INFINITY])(
    "formatDistanceSpoken rejects %d",
    (meters) => {
      expect(() => formatDistanceSpoken(meters)).toThrow("Invalid distance");
    },
  );

  it.each([-5, Number.NaN, Number.POSITIVE_INFINITY])(
    "formatDistance rejects %d instead of printing broken text",
    (meters) => {
      expect(() => formatDistance(meters)).toThrow("Invalid distance");
    },
  );

  it.each([
    [["WES-GT 740", "Diesel"], "WES-GT 740 ·\u00A0Diesel"],
    [[null, "Diesel"], "Diesel"],
    [["Hauptstr. 1", undefined, "850 m"], "Hauptstr. 1 ·\u00A0850 m"],
    [["", null], ""],
  ])("joinDetails(%j) = %s", (parts, expected) => {
    expect(joinDetails(parts)).toBe(expected);
  });

  it.each<[Parameters<typeof joinSpoken>[0], string]>([
    [["ARAL", "Hauptstr. 1"], "ARAL, Hauptstr. 1"],
    [["ARAL", null, false, "850 m"], "ARAL, 850 m"],
    [[undefined, ""], ""],
  ])("joinSpoken(%j) = %s", (parts, expected) => {
    expect(joinSpoken(parts)).toBe(expected);
  });

  it("toSpokenText drops word joiners and keeps the rest", () => {
    expect(toSpokenText(formatConsumption(6400))).toBe("6,4\u00A0L/100\u00A0km");
    expect(toSpokenText("1,800 €/L")).toBe("1,800 €/L");
  });

  it.each([
    [52_400, "52,4 L"],
    [40_000, "40,0 L"],
    [52_449, "52,4 L"],
    [52_450, "52,5 L"],
    [1_234_500, "1.234,5 L"],
  ])("formatLiters(%i) = %s", (ml, expected) => {
    expect(readable(formatLiters(ml))).toBe(expected);
  });

  it.each([
    [84_230, "84.230 km"],
    [2_000, "2.000 km"],
    [999, "999 km"],
    [0, "0 km"],
  ])("formatKm(%i) = %s", (km, expected) => {
    expect(readable(formatKm(km))).toBe(expected);
  });

  it.each([
    [6_400, "6,4 L/100 km"],
    [6_449, "6,4 L/100 km"],
    [12_000, "12,0 L/100 km"],
  ])("formatConsumption(%i) = %s", (mlPer100Km, expected) => {
    expect(readable(formatConsumption(mlPer100Km))).toBe(expected);
  });

  it("keeps value and unit together with a non-breaking space", () => {
    expect(formatEuro(100)).toBe("1,00\u00A0€");
    expect(formatConsumption(6_400)).toBe("6,4\u00A0L/\u2060100\u00A0km");
  });
});

describe("value and unit parts", () => {
  it("splits amount, consumption, distance and price for separate lines", () => {
    expect(formatEuroParts(18_240)).toEqual({ value: "182,40", unit: "€" });
    expect(formatConsumptionParts(6_400)).toEqual({ value: "6,4", unit: "L/\u2060100\u00A0km" });
    expect(formatKmParts(84_230)).toEqual({ value: "84.230", unit: "km" });
    expect(formatPricePerLiterTextParts(1749)).toEqual({ value: "1,749", unit: "€/\u2060L" });
  });
});

describe("decimalSeparator", () => {
  it("is a comma in German", () => {
    expect(decimalSeparator()).toBe(",");
  });
});

describe("formatPricePerLiterText", () => {
  it.each([
    [1749, "1,749 €/L"],
    [500, "0,500 €/L"],
  ])("%i → %s", (tenthCents, expected) => {
    expect(readable(formatPricePerLiterText(tenthCents))).toBe(expected);
  });
});

describe("formatCostPerKm", () => {
  it.each([
    [128, "0,128 €/km"],
    [0, "0,000 €/km"],
    [1500, "1,500 €/km"],
  ])("%i → %s", (tenthCents, expected) => {
    expect(readable(formatCostPerKm(tenthCents))).toBe(expected);
  });
});

describe("formatCentsValue", () => {
  it.each([
    [40, "4"],
    [45, "4,5"],
    [5, "0,5"],
    [100, "10"],
    [1, "0,1"],
  ])("writes %i tenths of a cent as %s", (tenthCents, expected) => {
    expect(formatCentsValue(tenthCents)).toBe(expected);
  });
});

describe("formatPricePerLiter", () => {
  it.each([
    [1749, "1,74", "9", "1 Euro 74,9 Cent pro Liter"],
    [1059, "1,05", "9", "1 Euro 5,9 Cent pro Liter"],
    [2000, "2,00", "0", "2 Euro 0,0 Cent pro Liter"],
    [500, "0,50", "0", "50,0 Cent pro Liter"],
    [999, "0,99", "9", "99,9 Cent pro Liter"],
    [4000, "4,00", "0", "4 Euro 0,0 Cent pro Liter"],
  ])("%i → %s + %s", (tenthCents, euroAndCents, tenthCent, accessibilityLabel) => {
    expect(formatPricePerLiter(tenthCents)).toEqual({
      euroAndCents,
      tenthCent,
      accessibilityLabel,
    });
  });

  it.each([-5, 1749.5, Number.NaN])("rejects %d instead of printing broken text", (tenthCents) => {
    expect(() => formatPricePerLiter(tenthCents)).toThrow("Invalid price");
  });
});

describe("date formats", () => {
  it.each([
    ["2026-11-18", "18. Nov."],
    ["2026-01-01", "1. Jan."],
    ["2026-05-03", "3. Mai"],
    ["2026-12-31", "31. Dez."],
  ])("formatDayShort(%s) = %s", (isoDate, expected) => {
    expect(formatDayShort(isoDate)).toBe(expected);
  });

  it.each([
    ["2026-11-18", { day: "18", month: "Nov." }],
    ["2026-05-03", { day: "3", month: "Mai" }],
    ["2026-03-01", { day: "1", month: "März" }],
    ["2026-09-22", { day: "22", month: "Sept." }],
  ])("formatDayShortParts(%s) splits day and month", (isoDate, expected) => {
    expect(formatDayShortParts(isoDate)).toEqual(expected);
  });

  it("formatDayShortParts rejects a day that does not exist", () => {
    expect(() => formatDayShortParts("2026-02-30")).toThrow("Invalid ISO date");
  });

  it.each([
    ["2026-01-10", "2026-12-03", "10. Jan."],
    ["2026-12-31", "2026-01-01", "31. Dez."],
    ["2025-12-31", "2026-01-01", "31. Dezember 2025"],
    ["2025-01-10", "2026-12-03", "10. Januar 2025"],
    ["2027-01-10", "2026-12-03", "10. Januar 2027"],
  ])("formatDayWithYearIfOld(%s, today %s) = %s", (isoDate, today, expected) => {
    expect(formatDayWithYearIfOld(isoDate, today)).toBe(expected);
  });

  it.each([
    ["2026-11-18", "2026-12-03", "18. November"],
    ["2026-01-02", "2026-12-03", "2. Januar"],
    ["2025-12-31", "2026-01-01", "31. Dezember 2025"],
    ["2027-01-10", "2026-12-03", "10. Januar 2027"],
  ])("formatDateSpoken(%s, today %s) = %s", (isoDate, today, expected) => {
    expect(formatDateSpoken(isoDate, today)).toBe(expected);
  });

  it.each([
    ["2026-11-18", "November 2026"],
    ["2026-11-01", "November 2026"],
    ["2026-11-30", "November 2026"],
    ["2027-01-01", "Januar 2027"],
  ])("formatMonth(%s) = %s", (isoDate, expected) => {
    expect(formatMonth(isoDate)).toBe(expected);
  });

  it.each([
    ["2026-11", "November 2026"],
    ["2027-01", "Januar 2027"],
  ])("formatMonthKey(%s) = %s", (month, expected) => {
    expect(formatMonthKey(month)).toBe(expected);
  });

  it.each([
    ["2026-01", "Jan."],
    ["2026-02", "Feb."],
    ["2026-03", "März"],
    ["2026-04", "Apr."],
    ["2026-05", "Mai"],
    ["2026-06", "Juni"],
    ["2026-07", "Juli"],
    ["2026-08", "Aug."],
    ["2026-09", "Sept."],
    ["2026-10", "Okt."],
    ["2026-11", "Nov."],
    ["2026-12", "Dez."],
  ])("formatMonthShort(%s) = %s", (month, expected) => {
    expect(formatMonthShort(month)).toBe(expected);
  });

  it.each([
    ["2026-03", "M"],
    ["2026-12", "D"],
  ])("formatMonthNarrow(%s) = %s", (month, expected) => {
    expect(formatMonthNarrow(month)).toBe(expected);
  });

  it("rejects a month key that is not YYYY-MM", () => {
    expect(() => formatMonthKey("2026-13")).toThrow("Invalid ISO date");
    expect(() => formatMonthNarrow("2026-1")).toThrow("Invalid ISO date");
    expect(() => formatMonthShort("2026-1")).toThrow("Invalid ISO date");
  });

  it.each([
    ["2026-11-18", "18. November 2026"],
    ["2027-01-01", "1. Januar 2027"],
    ["2026-12-31", "31. Dezember 2026"],
    ["2028-02-29", "29. Februar 2028"],
  ])("formatDate(%s) = %s", (isoDate, expected) => {
    expect(formatDate(isoDate)).toBe(expected);
  });

  it.each([
    ["2026-11-18", "18.11.2026"],
    ["2026-01-05", "05.01.2026"],
    ["2026-12-31", "31.12.2026"],
  ])("formatDateNumeric(%s) = %s", (isoDate, expected) => {
    expect(formatDateNumeric(isoDate)).toBe(expected);
  });

  it("formatDateNumeric rejects a day that does not exist", () => {
    expect(() => formatDateNumeric("2026-02-30")).toThrow("Invalid ISO date");
  });

  it("never shifts an ISO date by the device time zone", () => {
    // First and last day of a month are where a UTC/local mix-up would show.
    expect(formatDayShort("2026-03-01")).toBe("1. März");
    expect(formatMonth("2026-02-28")).toBe("Februar 2026");
    expect(formatDate("2026-03-01")).toBe("1. März 2026");
    expect(formatDate("2026-12-31")).toBe("31. Dezember 2026");
  });

  it.each(["18.11.2026", "2026-02-30", "2026-04-31", "2026-11-18T10:00", "2027-02-29"])(
    "rejects %s instead of printing a wrong date",
    (isoDate) => {
      expect(() => formatDayShort(isoDate)).toThrow("Invalid ISO date");
      expect(() => formatDate(isoDate)).toThrow("Invalid ISO date");
    },
  );

  it.each([
    [new Date(2026, 10, 25, 9, 52), "abgerufen um 09:52"],
    [new Date(2026, 10, 25, 0, 5), "abgerufen um 00:05"],
    [new Date(2026, 10, 25, 23, 59), "abgerufen um 23:59"],
  ])("formatFetchedAt(%s) = %s", (fetchedAt, expected) => {
    expect(formatFetchedAt(fetchedAt, new Date(2026, 10, 25, 23, 59))).toBe(expected);
  });

  it("formatFetchedAt names the day when it is not today", () => {
    const now = new Date(2026, 10, 30, 8, 0);
    expect(formatFetchedAt(new Date(2026, 10, 28, 9, 52), now)).toBe(
      "abgerufen am 28. Nov. um 09:52",
    );
    expect(formatFetchedAt(new Date(2026, 10, 29, 23, 59), now)).toBe(
      "abgerufen am 29. Nov. um 23:59",
    );
  });

  it.each([
    [
      "another year names the year",
      new Date(2025, 10, 28, 9, 52),
      new Date(2026, 10, 30, 8, 0),
      "abgerufen am 28. November 2025 um 09:52",
    ],
    [
      "New Year's Eve seen on 1 January",
      new Date(2026, 11, 31, 23, 59),
      new Date(2027, 0, 1, 0, 1),
      "abgerufen am 31. Dezember 2026 um 23:59",
    ],
    [
      "yesterday just before midnight",
      new Date(2026, 10, 29, 23, 59),
      new Date(2026, 10, 30, 0, 0),
      "abgerufen am 29. Nov. um 23:59",
    ],
    [
      "today right after midnight",
      new Date(2026, 10, 30, 0, 0),
      new Date(2026, 10, 30, 0, 1),
      "abgerufen um 00:00",
    ],
  ])("formatFetchedAt: %s", (_name, fetchedAt, now, expected) => {
    expect(formatFetchedAt(fetchedAt, now)).toBe(expected);
  });
});

describe("spoken forms", () => {
  it("speaks liters, consumption and cost per km in words", () => {
    expect(formatLitersSpoken(52_400)).toBe("52,4 Liter");
    expect(formatEuroSpoken(7_433)).toBe("74,33 Euro");
    expect(formatConsumptionSpoken(6_400)).toBe("6,4 Liter pro 100 Kilometer");
    expect(formatCostPerKmSpoken(128)).toBe("12,8 Cent pro Kilometer");
    expect(formatApproxKmSpoken(1_040)).toBe("circa 1.040 Kilometer");
    expect(formatKmSpoken(84_230)).toBe("84.230 Kilometer");
  });

  it("speaks a missing value by its cause", () => {
    expect(speakNoValue("noRefueling")).toBe("keine Betankung");
    expect(speakNoValue("noData")).toBe("keine Daten");
  });

  it("speaks the price per liter in euro and cent, or in cent below one euro", () => {
    expect(formatPricePerLiterSpoken(1749)).toBe("1 Euro 74,9 Cent pro Liter");
    expect(formatPricePerLiterSpoken(999)).toBe("99,9 Cent pro Liter");
  });
});

describe("formatApproxKmParts", () => {
  it("marks the value as approximate", () => {
    expect(formatApproxKmParts(780)).toEqual({ value: "ca.\u00A0780", unit: "km" });
    expect(formatApproxKmParts(1_000).value).toBe("ca.\u00A01.000");
    expect(formatApproxKmParts(7_500).value).toBe("ca.\u00A07.500");
  });
});

describe("formatApproxKm", () => {
  it("joins the approximate value and the unit with non-breaking spaces", () => {
    expect(formatApproxKm(780)).toBe("ca.\u00A0780\u00A0km");
  });

  it("groups thousands", () => {
    expect(formatApproxKm(1_000)).toBe("ca.\u00A01.000\u00A0km");
    expect(formatApproxKm(12_345)).toBe("ca.\u00A012.345\u00A0km");
  });

  it("rounds to whole kilometers", () => {
    expect(formatApproxKm(780.4)).toBe("ca.\u00A0780\u00A0km");
    expect(formatApproxKm(780.6)).toBe("ca.\u00A0781\u00A0km");
    expect(formatApproxKm(999.5)).toBe("ca.\u00A01.000\u00A0km");
  });
});
