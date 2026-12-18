import type { SupportedLanguage } from "@/lib/language";
import {
  CENTS_PER_EURO,
  EURO_FRACTION_DIGITS,
  ML_PER_LITER,
  PRICE_PER_LITER_FRACTION_DIGITS,
  TENTH_CENTS_PER_EURO,
} from "@/lib/units";

import type { ListedRefueling } from "../types";

// CSV export of the refuelings (ADR 0024). Pure: separator, decimal sign and texts come in as
// parameters, so nothing here depends on i18n or the device.

/** What differs between the CSV of a German and an English spreadsheet program. */
export type CsvFormat = {
  separator: string;
  decimal: string;
  /** Excel only reads umlauts in UTF-8 files correctly if the file starts with a byte order mark. */
  hasBom: boolean;
};

/** German Excel splits columns at ";" and reads "," as the decimal sign, so the file needs both. */
export const CSV_FORMATS: Record<SupportedLanguage, CsvFormat> = {
  de: { separator: ";", decimal: ",", hasBom: true },
  en: { separator: ",", decimal: ".", hasBom: false },
};

/** The columns in file order; `CsvTexts.headers` has the titles in the app language. */
export const CSV_COLUMNS = [
  "date",
  "odometer",
  "liters",
  "pricePerLiter",
  "total",
  "fullTank",
  "station",
  "address",
] as const;
export type CsvColumn = (typeof CSV_COLUMNS)[number];

export type CsvTexts = {
  headers: Record<CsvColumn, string>;
  yes: string;
  no: string;
};

const BOM = "\uFEFF";
const LINE_END = "\r\n";
const QUOTE = '"';
/** Digits after the decimal sign: the exact stored precision (ml, tenths of a cent, cents). */
const LITER_DIGITS = Math.log10(ML_PER_LITER);
/** A cell that starts with one of these is a formula for spreadsheet programs (CSV injection). */
const FORMULA_STARTS = ["=", "+", "-", "@", "\t", "\r"];
const FORMULA_GUARD = "'";
const MAX_FILE_NAME_PART = 40;
/** Accents and umlaut dots that "NFD" splits off a letter (U+0300 to U+036F). */
const COMBINING_MARKS = /[\u0300-\u036f]/g;

/**
 * 52400, 1000, 3, "," → "52,400". Integer arithmetic only, so no rounding errors. Only for
 * amounts of zero or more: a negative one would lose its sign in the fraction and the formula
 * guard would turn it into text. The database constraints keep every amount positive.
 */
function scaled(amount: number, perUnit: number, digits: number, decimal: string): string {
  const whole = Math.trunc(amount / perUnit);
  const fraction = String(amount % perUnit).padStart(digits, "0");
  return `${whole}${decimal}${fraction}`;
}

function cell(text: string, separator: string): string {
  const safe = FORMULA_STARTS.some((start) => text.startsWith(start))
    ? `${FORMULA_GUARD}${text}`
    : text;
  const needsQuotes = [separator, QUOTE, "\n", "\r"].some((special) => safe.includes(special));
  return needsQuotes ? `${QUOTE}${safe.replaceAll(QUOTE, QUOTE + QUOTE)}${QUOTE}` : safe;
}

/** Oldest first; ISO dates sort as text, the same day by odometer (ADR 0012). */
function byDateThenOdometer(a: ListedRefueling, b: ListedRefueling): number {
  if (a.refueledOn !== b.refueledOn) return a.refueledOn < b.refueledOn ? -1 : 1;
  return a.odometerKm - b.odometerKm;
}

function row(refueling: ListedRefueling, format: CsvFormat, texts: CsvTexts): string[] {
  const { decimal } = format;
  return [
    refueling.refueledOn,
    String(refueling.odometerKm),
    scaled(refueling.volumeMl, ML_PER_LITER, LITER_DIGITS, decimal),
    scaled(
      refueling.pricePerLiterTenthCents,
      TENTH_CENTS_PER_EURO,
      PRICE_PER_LITER_FRACTION_DIGITS,
      decimal,
    ),
    scaled(refueling.totalCents, CENTS_PER_EURO, EURO_FRACTION_DIGITS, decimal),
    refueling.isFullTank ? texts.yes : texts.no,
    refueling.stationName,
    refueling.stationAddress ?? "",
  ];
}

/**
 * The CSV text of the refuelings, oldest first (as a spreadsheet wants a time series). Dates are
 * ISO (2026-11-18): every spreadsheet reads them in any locale. Refuelings that are not stored
 * yet (waiting or failed, ADR 0023) are left out.
 */
export function buildRefuelingsCsv(
  refuelings: readonly ListedRefueling[],
  format: CsvFormat,
  texts: CsvTexts,
): string {
  const stored = refuelings.filter((refueling) => !refueling.syncState).sort(byDateThenOdometer);
  const lines = [
    CSV_COLUMNS.map((column) => texts.headers[column]),
    ...stored.map((refueling) => row(refueling, format, texts)),
  ].map((cells) => cells.map((text) => cell(text, format.separator)).join(format.separator));
  return `${format.hasBom ? BOM : ""}${lines.join(LINE_END)}${LINE_END}`;
}

/**
 * "tankwart-golf-gti-2026-12-13.csv": the vehicle name as a safe file name part (umlauts lose
 * their dots, everything else becomes "-"), or "vehicle" if nothing is left.
 */
export function csvFileName(vehicleName: string, isoDate: string): string {
  const part = vehicleName
    .normalize("NFD")
    .replace(COMBINING_MARKS, "")
    .toLowerCase()
    .replaceAll("ß", "ss")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_FILE_NAME_PART)
    .replace(/-+$/g, "");
  return `tankwart-${part || "vehicle"}-${isoDate}.csv`;
}
