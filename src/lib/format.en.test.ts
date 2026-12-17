// The same formatters with the UI language switched to English (en-GB).
import {
  decimalSeparator,
  formatApproxKm,
  formatConsumption,
  formatConsumptionSpoken,
  formatDate,
  formatDateSpoken,
  formatEuroSpoken,
  formatCostPerKmSpoken,
  formatDateNumeric,
  formatDayShort,
  formatDistance,
  formatEuro,
  formatFetchedAt,
  formatKm,
  formatLiters,
  formatMonth,
  formatPricePerLiter,
  formatPricePerLiterText,
  formatTimeOfDay,
} from "./format";
import { i18n } from "./i18n";
import { decimalInputText, parseDecimal } from "./parse";
import { readable } from "./readableText";

beforeAll(async () => {
  await i18n.changeLanguage("en");
});
afterAll(async () => {
  await i18n.changeLanguage("de");
});

describe("English number formats", () => {
  it("uses a decimal point and comma grouping", () => {
    expect(readable(formatEuro(18_240))).toBe("182.40 €");
    expect(readable(formatEuro(1_234_567))).toBe("12,345.67 €");
    expect(readable(formatKm(84_230))).toBe("84,230 km");
    expect(readable(formatLiters(52_400))).toBe("52.4 L");
    expect(readable(formatConsumption(6_400))).toBe("6.4 L/100 km");
    expect(readable(formatDistance(1_240))).toBe("1.2 km");
    expect(readable(formatPricePerLiterText(1_749))).toBe("1.749 €/L");
  });

  it("writes the price board with a point and English spoken text", () => {
    expect(formatPricePerLiter(1_749)).toEqual({
      euroAndCents: "1.74",
      tenthCent: "9",
      accessibilityLabel: "1 euro 74.9 cents per litre",
    });
    expect(formatPricePerLiter(500).accessibilityLabel).toBe("50.0 cents per litre");
  });

  it("speaks the euro in the singular and the plural", () => {
    expect(formatPricePerLiter(1_749).accessibilityLabel).toBe("1 euro 74.9 cents per litre");
    expect(formatPricePerLiter(2_050).accessibilityLabel).toBe("2 euros 5.0 cents per litre");
  });

  it("translates words inside formatted values", () => {
    expect(readable(formatApproxKm(780))).toBe("approx. 780 km");
    expect(formatConsumptionSpoken(6_400)).toBe("6.4 litres per 100 kilometres");
    expect(formatCostPerKmSpoken(128)).toBe("12.8 cents per kilometre");
    expect(formatEuroSpoken(7_433)).toBe("74.33 euros");
    expect(formatDateSpoken("2026-11-18", "2026-12-03")).toBe("18 November");
    expect(formatDateSpoken("2025-11-18", "2026-12-03")).toBe("18 November 2025");
  });
});

describe("English date formats", () => {
  it("writes day before month, in English month names", () => {
    expect(formatDayShort("2026-11-18")).toBe("18 Nov");
    expect(formatDate("2026-11-18")).toBe("18 November 2026");
    expect(formatMonth("2026-11-18")).toBe("November 2026");
    expect(formatDateNumeric("2026-11-18")).toBe("18/11/2026");
  });

  it("uses a 24-hour clock", () => {
    expect(formatTimeOfDay(new Date(2026, 10, 18, 15, 5))).toBe("15:05");
  });

  it("names the fetch time in English", () => {
    const now = new Date(2026, 10, 18, 12, 0);
    expect(formatFetchedAt(new Date(2026, 10, 18, 9, 52), now)).toBe("Updated 09:52");
    expect(formatFetchedAt(new Date(2026, 10, 17, 9, 52), now)).toBe("Updated 17 Nov at 09:52");
  });
});

describe("English decimal input", () => {
  it("starts a decimal field with a point and still reads both separators", () => {
    expect(decimalSeparator()).toBe(".");
    expect(decimalInputText(45.5, decimalSeparator(), 2)).toBe("45.50");
    expect(parseDecimal("45.5")).toBe(45.5);
    expect(parseDecimal("45,5")).toBe(45.5);
  });
});
