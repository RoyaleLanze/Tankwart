// Central formatting for amounts and dates in the locale of the UI language. Inputs use the
// database units (cents, ml, tenths of a cent, km), so callers never convert on their own.
import type { MonthKey } from "@/features/stats/logic/period";

import { i18n, type TextKey, translate } from "./i18n";
import { FALLBACK_LANGUAGE, FORMAT_LOCALE, isSupportedLanguage } from "./language";
import { todayIsoDate } from "./today";
import {
  CENTS_PER_EURO,
  COST_PER_KM_FRACTION_DIGITS,
  LITER_FRACTION_DIGITS,
  METERS_PER_KM,
  ML_PER_LITER,
  TENTH_CENTS_PER_CENT,
  TENTH_CENTS_PER_EURO,
} from "./units";

/** Locale of the active UI language, so a language switch changes every format. */
function currentLocale(): string {
  const language = isSupportedLanguage(i18n.language) ? i18n.language : FALLBACK_LANGUAGE;
  return FORMAT_LOCALE[language];
}

/** Creates the Intl formatter once per locale; Intl constructors are expensive. */
function perLocale<T>(create: (locale: string) => T): () => T {
  const cache = new Map<string, T>();
  return () => {
    const locale = currentLocale();
    const cached = cache.get(locale) ?? create(locale);
    cache.set(locale, cached);
    return cached;
  };
}

/** Shown instead of a value that does not exist (no interval, no refueling in the month). */
export const NO_VALUE = "–";

/** Why a figure is missing: a month without refueling, or a figure that cannot be derived. */
export type NoValueCause = "noRefueling" | "noData";

const NO_VALUE_SPOKEN_KEY: Record<NoValueCause, TextKey> = {
  noRefueling: "common.noRefuelingSpoken",
  noData: "common.noValue",
};

/** The dash as TalkBack should read it: "keine Betankung" or "keine Daten", by cause. */
export function speakNoValue(cause: NoValueCause): string {
  return translate(NO_VALUE_SPOKEN_KEY[cause]);
}

/** Non-breaking space, so a value never wraps away from its unit. */
const NBSP = "\u00A0";

/** Word joiner: invisible, stops Android from breaking a line after the slash in "€/L" (issue #55). */
const WJ = "\u2060";

/** Units as shown in input fields (affixes) and after values. */
export const UNIT_LITER = "L";
export const UNIT_EURO = "€";
export const UNIT_PRICE_PER_LITER = `€/${WJ}L`;
export const UNIT_COST_PER_KM = `€/${WJ}km`;
export const UNIT_KM = "km";
export const UNIT_METER = "m";
/** Short form of cent; the spoken form ("Cent") lives in the texts. */
export const UNIT_CENT = "ct";

/** Unit after every euro amount, e.g. "182,40 €" (German) or "182.40 €" (English). */
export const EURO_SUFFIX = `${NBSP}${UNIT_EURO}`;

const twoDecimals = perLocale(
  (locale) => new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
);
const oneDecimal = perLocale(
  (locale) => new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
);
const centsUpToOneDecimal = perLocale(
  (locale) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }),
);
const liters = perLocale(
  (locale) =>
    new Intl.NumberFormat(locale, {
      minimumFractionDigits: LITER_FRACTION_DIGITS,
      maximumFractionDigits: LITER_FRACTION_DIGITS,
    }),
);
const costPerKm = perLocale(
  (locale) =>
    new Intl.NumberFormat(locale, {
      minimumFractionDigits: COST_PER_KM_FRACTION_DIGITS,
      maximumFractionDigits: COST_PER_KM_FRACTION_DIGITS,
    }),
);
const wholeNumber = perLocale(
  (locale) => new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }),
);

/** "," in German, "." in English: euros and cents of a price board, text of a decimal field. */
export const decimalSeparator = perLocale(
  (locale) =>
    new Intl.NumberFormat(locale).formatToParts(1.1).find((part) => part.type === "decimal")
      ?.value ?? ".",
);

/** 52400 → "52,4 L" */
export function formatLiters(ml: number): string {
  return `${liters().format(ml / ML_PER_LITER)}${NBSP}${UNIT_LITER}`;
}

/** A formatted number and its unit, for layouts that show them on separate lines (KpiTile). */
export type ValueWithUnit = { value: string; unit: string };

function joinValueUnit({ value, unit }: ValueWithUnit): string {
  return `${value}${NBSP}${unit}`;
}

/** 18240 → { value: "182,40", unit: "€" } ("182.40" in English) */
export function formatEuroParts(cents: number): ValueWithUnit {
  return { value: twoDecimals().format(cents / CENTS_PER_EURO), unit: UNIT_EURO };
}

/** 18240 → "182,40 €" ("182.40 €" in English) */
export function formatEuro(cents: number): string {
  return joinValueUnit(formatEuroParts(cents));
}

/** 18240 → "182,40 Euro": TalkBack reads a lone "€" badly. */
export function formatEuroSpoken(cents: number): string {
  return i18n.t("format.euroSpoken", { value: twoDecimals().format(cents / CENTS_PER_EURO) });
}

/** 84230 → { value: "84.230", unit: "km" } ("84,230" in English) */
export function formatKmParts(km: number): ValueWithUnit {
  return { value: wholeNumber().format(km), unit: UNIT_KM };
}

/** 84230 → "84.230 km" ("84,230 km" in English) */
export function formatKm(km: number): string {
  return joinValueUnit(formatKmParts(km));
}

/** 84230 → "84.230 Kilometer": TalkBack reads "km" as two letters. */
export function formatKmSpoken(km: number): string {
  return i18n.t("format.kmSpoken", { value: wholeNumber().format(km) });
}

/** 780 → { value: "ca. 780", unit: "km" }: an estimate, marked as such by the "ca." */
export function formatApproxKmParts(km: number): ValueWithUnit {
  return {
    value: i18n.t("format.approxValue", { value: wholeNumber().format(km) }),
    unit: UNIT_KM,
  };
}

/** 780 → "ca. 780 km", for a line of text */
export function formatApproxKm(km: number): string {
  return joinValueUnit(formatApproxKmParts(km));
}

/** 780 → "circa 780 Kilometer" */
export function formatApproxKmSpoken(km: number): string {
  return i18n.t("format.approxKmSpoken", { value: wholeNumber().format(km) });
}

/** Whole meters of a distance; throws for values that are no distance. */
function roundedMeters(meters: number): number {
  if (!Number.isFinite(meters) || meters < 0) {
    throw new Error(`Invalid distance in meters: ${meters}`);
  }
  return Math.round(meters);
}

/** Distance to a station in meters: 850 → "850 m", 1240 → "1,2 km". Rounded before the unit is chosen. */
export function formatDistance(meters: number): string {
  const rounded = roundedMeters(meters);
  if (rounded < METERS_PER_KM) return `${wholeNumber().format(rounded)}${NBSP}${UNIT_METER}`;
  return `${oneDecimal().format(rounded / METERS_PER_KM)}${NBSP}${UNIT_KM}`;
}

/** 850 → "850 Meter", 1240 → "1,2 Kilometer": TalkBack reads "m" and "km" as letters. */
export function formatDistanceSpoken(meters: number): string {
  const rounded = roundedMeters(meters);
  if (rounded < METERS_PER_KM) {
    return i18n.t("format.metersSpoken", { value: wholeNumber().format(rounded) });
  }
  return i18n.t("format.kmSpoken", { value: oneDecimal().format(rounded / METERS_PER_KM) });
}

/** Separator dot between the details of a line, on its own for layouts that place it themselves. */
export const DETAILS_DOT = "·";

// No-break space after the dot: a line may end before the separator, never right after it.
export const DETAILS_SEPARATOR = ` ${DETAILS_DOT}${NBSP}`;

// Between a title and a small word behind it: the dot stays at the title, the word may wrap.
export const SUFFIX_SEPARATOR = `${NBSP}${DETAILS_DOT} `;

/** Text for screen readers: drops the invisible word joiners, which only steer line breaks. */
export function toSpokenText(text: string): string {
  return text.replaceAll(WJ, "");
}

/** Joins the given parts for a card subtitle and skips missing ones: ["WES-GT 740", "Diesel"] → "WES-GT 740 · Diesel". */
export function joinDetails(parts: readonly (string | null | undefined)[]): string {
  return parts.filter(Boolean).join(DETAILS_SEPARATOR);
}

/** What a screen reader hears between the parts of a line instead of the visible "·". */
const SPOKEN_SEPARATOR = ", ";

/** Spoken twin of `joinDetails`: ["ARAL", "Hauptstr. 1"] → "ARAL, Hauptstr. 1". Skips `false` for `cond && text`. */
export function joinSpoken(parts: readonly (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(SPOKEN_SEPARATOR);
}

/** 6400 ml per 100 km → { value: "6,4", unit: "L/100 km" } */
export function formatConsumptionParts(mlPer100Km: number): ValueWithUnit {
  return {
    value: oneDecimal().format(mlPer100Km / ML_PER_LITER),
    unit: `L/${WJ}100${NBSP}km`,
  };
}

/** 6400 ml per 100 km → "6,4 L/100 km" */
export function formatConsumption(mlPer100Km: number): string {
  return joinValueUnit(formatConsumptionParts(mlPer100Km));
}

/** 52400 → "52,4 Liter": TalkBack reads a lone "L" as a letter. */
export function formatLitersSpoken(ml: number): string {
  return i18n.t("format.litersSpoken", { value: liters().format(ml / ML_PER_LITER) });
}

/** 6400 ml per 100 km → "6,4 Liter pro 100 Kilometer" */
export function formatConsumptionSpoken(mlPer100Km: number): string {
  return i18n.t("format.consumptionSpoken", { value: formatConsumptionParts(mlPer100Km).value });
}

/** Price per liter split like a price board: 1749 → "1,74" + superscript "9". */
export type PricePerLiterParts = {
  euroAndCents: string;
  tenthCent: string;
  /** Spoken form for screen readers, e.g. "1 Euro 74,9 Cent pro Liter". */
  accessibilityLabel: string;
};

/** Expects a whole number of tenths of a cent ≥ 0, as validated by the refueling schema. */
export function formatPricePerLiter(tenthCents: number): PricePerLiterParts {
  if (!Number.isInteger(tenthCents) || tenthCents < 0) {
    throw new Error(`Invalid price in tenths of a cent: ${tenthCents}`);
  }
  const euros = Math.floor(tenthCents / TENTH_CENTS_PER_EURO);
  const restTenthCents = tenthCents % TENTH_CENTS_PER_EURO;
  const cents = Math.floor(restTenthCents / TENTH_CENTS_PER_CENT);
  const centValue = oneDecimal().format(restTenthCents / TENTH_CENTS_PER_CENT);
  return {
    euroAndCents: `${euros}${decimalSeparator()}${String(cents).padStart(2, "0")}`,
    tenthCent: String(restTenthCents % TENTH_CENTS_PER_CENT),
    // "50,0 Cent pro Liter" instead of "0 Euro 50,0 Cent pro Liter".
    accessibilityLabel:
      euros > 0
        ? i18n.t("format.euroAndCentPerLiter", { count: euros, euros, value: centValue })
        : i18n.t("format.centPerLiter", { value: centValue }),
  };
}

/** 1749 → { value: "1,749", unit: "€/L" }: the whole price without superscript. */
export function formatPricePerLiterTextParts(tenthCents: number): ValueWithUnit {
  const { euroAndCents, tenthCent } = formatPricePerLiter(tenthCents);
  return { value: `${euroAndCents}${tenthCent}`, unit: UNIT_PRICE_PER_LITER };
}

/** 1749 → "1 Euro 74,9 Cent pro Liter" */
export function formatPricePerLiterSpoken(tenthCents: number): string {
  return formatPricePerLiter(tenthCents).accessibilityLabel;
}

/** 1749 → "1,749 €/L": the whole price as plain text, e.g. in a hint (no superscript). */
export function formatPricePerLiterText(tenthCents: number): string {
  return joinValueUnit(formatPricePerLiterTextParts(tenthCents));
}

/**
 * A price difference in tenths of a cent as cents, with a decimal only if there is one:
 * 40 → "4", 45 → "4,5". The caller adds the unit ("ct" or "Cent").
 */
export function formatCentsValue(tenthCents: number): string {
  return centsUpToOneDecimal().format(tenthCents / TENTH_CENTS_PER_CENT);
}

function costPerKmValue(tenthCents: number): string {
  return costPerKm().format(tenthCents / TENTH_CENTS_PER_EURO);
}

/** Spending per km in tenths of a cent: 128 → "0,128 €/km". */
export function formatCostPerKm(tenthCents: number): string {
  return joinValueUnit({ value: costPerKmValue(tenthCents), unit: UNIT_COST_PER_KM });
}

/** 128 → "12,8 Cent pro Kilometer", like the price per liter */
export function formatCostPerKmSpoken(tenthCents: number): string {
  return i18n.t("format.costPerKmSpoken", { value: formatCentsValue(tenthCents) });
}

// Dates from the database are ISO dates without time ("2026-11-18"). They are read and
// formatted in UTC, so the device time zone can never shift them to the previous day.
const dayShort = perLocale(
  (locale) => new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" }),
);
const dayLong = perLocale(
  (locale) =>
    new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }),
);
const dayNumeric = perLocale(
  (locale) =>
    new Intl.DateTimeFormat(locale, {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      timeZone: "UTC",
    }),
);
const dayLongNoYear = perLocale(
  (locale) => new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" }),
);
const monthLong = perLocale(
  (locale) => new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }),
);
const monthNarrow = perLocale(
  (locale) => new Intl.DateTimeFormat(locale, { month: "narrow", timeZone: "UTC" }),
);
const timeOfDay = perLocale(
  (locale) => new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" }),
);

function parseIsoDate(isoDate: string): Date {
  const date = new Date(`${isoDate}T00:00:00Z`);
  // The round trip also rejects days that do not exist: "2026-02-30" would become 2 March.
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== isoDate) {
    throw new Error(`Invalid ISO date: ${isoDate}`);
  }
  return date;
}

/** "2026-11-18" → "18. Nov." */
export function formatDayShort(isoDate: string): string {
  return dayShort().format(parseIsoDate(isoDate));
}

/** "2026-11-18" → { day: "18", month: "Nov." }: the parts of formatDayShort, e.g. for a date column. */
export function formatDayShortParts(isoDate: string): { day: string; month: string } {
  const parts = dayShort().formatToParts(parseIsoDate(isoDate));
  const part = (type: "day" | "month") => parts.find((p) => p.type === type)?.value ?? "";
  return { day: part("day"), month: part("month") };
}

function isCurrentYear(isoDate: string, today: string): boolean {
  return isoDate.slice(0, 4) === today.slice(0, 4);
}

/** "2026-11-18" → "18. November 2026" */
export function formatDate(isoDate: string): string {
  return dayLong().format(parseIsoDate(isoDate));
}

/**
 * "2026-11-18" → "18. November" in the current year, "18. November 2025" in another one: the
 * spoken date, because TalkBack reads abbreviations like "Nov." badly. `today` is injectable for tests.
 */
export function formatDateSpoken(isoDate: string, today: string = todayIsoDate()): string {
  return isCurrentYear(isoDate, today)
    ? dayLongNoYear().format(parseIsoDate(isoDate))
    : formatDate(isoDate);
}

/** "2026-11-18" → "18.11.2026", for a date shown in an input field */
export function formatDateNumeric(isoDate: string): string {
  return dayNumeric().format(parseIsoDate(isoDate));
}

/**
 * "2026-11-18" → "18. Nov." in the current year, "18. November 2025" in another one, so an old
 * date is never mistaken for a recent one. `today` is injectable for tests.
 */
export function formatDayWithYearIfOld(isoDate: string, today: string = todayIsoDate()): string {
  return isCurrentYear(isoDate, today) ? formatDayShort(isoDate) : formatDate(isoDate);
}

/** "2026-11-18" (any day of the month) → "November 2026" */
export function formatMonth(isoDate: string): string {
  return monthLong().format(parseIsoDate(isoDate));
}

/** "2026-11" → "November 2026" */
export function formatMonthKey(month: MonthKey): string {
  return formatMonth(firstDayOf(month));
}

/** "2026-12" → "Dez.", for bar labels with little room; the month part of formatDayShort, so both agree. */
export function formatMonthShort(month: MonthKey): string {
  return formatDayShortParts(firstDayOf(month)).month;
}

/** "2026-03" → "M", for axis labels with little room */
export function formatMonthNarrow(month: MonthKey): string {
  return monthNarrow().format(parseIsoDate(firstDayOf(month)));
}

function firstDayOf(month: MonthKey): string {
  return `${month}-01`;
}

/** Local time of day → "09:52" */
export function formatTimeOfDay(date: Date): string {
  return timeOfDay().format(date);
}

/**
 * Local time of a price fetch → "abgerufen um 09:52". On another day the date is named
 * ("abgerufen am 28. Nov. um 09:52"), in another year with the year ("28. November 2025").
 */
export function formatFetchedAt(fetchedAt: Date, now: Date = new Date()): string {
  const time = formatTimeOfDay(fetchedAt);
  const day = todayIsoDate(fetchedAt);
  const today = todayIsoDate(now);
  if (day === today) return i18n.t("format.fetchedAt", { time });
  return i18n.t("format.fetchedAtOn", { date: formatDayWithYearIfOld(day, today), time });
}

/** Local day of an instant → "18. Nov." (with the year if it is not the year of `now`). */
export function formatDayRelativeTo(date: Date, now: Date = new Date()): string {
  return formatDayWithYearIfOld(todayIsoDate(date), todayIsoDate(now));
}

/** Local day and time of an instant → "18. Nov., 15:00" (with the year if it is not the current one). */
export function formatDayAndTime(date: Date, now: Date = new Date()): string {
  return i18n.t("format.dayAndTime", {
    date: formatDayRelativeTo(date, now),
    time: formatTimeOfDay(date),
  });
}
