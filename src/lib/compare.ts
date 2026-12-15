// Pure, dependency-free helpers for sorting, shared by the logic of several features.

/** Plain code-unit comparison; ISO dates sort correctly this way, independent of the locale. */
export function compareStrings(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

// One shared collator: in Hermes, `localeCompare(b, "de")` was measured at about 1.2 ms per call
// (2,000 calls: 2,428 ms), the same calls through a reused collator took 3 ms in total (#191).
const germanCollator = new Intl.Collator("de");

/** Locale-aware comparison for German names (umlauts sort like their base letter). */
export function compareGerman(a: string, b: string): number {
  return germanCollator.compare(a, b);
}
