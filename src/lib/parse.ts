// Central parsing of number input from text fields, the counterpart to format.ts.
// Text that is not a number becomes NaN, and more digits than a number holds become Infinity.
// The zod schemas report both as an error at the field. Pure like logic/: no i18n here, the
// decimal separator of the UI language is passed in by the hooks (see decimalInputText).

const WHOLE_NUMBER = /^\d+$/;
// Comma and dot are both decimal separators (design-system.md → TextField).
const DECIMAL = /^\d+(?:[.,]\d+)?$/;

/** "84000" → 84000. Signs, separators and decimals are invalid. */
export function parseWholeNumber(text: string): number {
  const trimmed = text.trim();
  return WHOLE_NUMBER.test(trimmed) ? Number(trimmed) : Number.NaN;
}

/**
 * "45,5" or "45.5" → 45.5. A dot is always a decimal separator, so "1.000" is 1. Thousands
 * separators are deliberately unsupported: "1,000" is 1, not 1000, in either language.
 */
export function parseDecimal(text: string): number {
  const trimmed = text.trim();
  return DECIMAL.test(trimmed) ? Number(trimmed.replace(",", ".")) : Number.NaN;
}

/**
 * 45.5 → "45,5" with separator "," (German), "45.5" with "." (English): the text a decimal
 * field starts with when editing. The way back to parseDecimal: all digits, no rounding and no
 * unit, so saving unchanged keeps the value. `minFractionDigits` pads with zeros (45.5 with 2
 * → "45,50"), never cuts digits off.
 * Holds for 0 and for 0.000001 up to below 10^21 (every database amount in liters); outside
 * that range JavaScript writes an exponent ("1e-7"), which parseDecimal rejects.
 */
export function decimalInputText(value: number, separator: string, minFractionDigits = 0): string {
  const [whole, fraction = ""] = String(value).split(".");
  const padded = fraction.padEnd(minFractionDigits, "0");
  return padded ? `${whole}${separator}${padded}` : whole;
}
