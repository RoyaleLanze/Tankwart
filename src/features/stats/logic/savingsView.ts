// How the month comparison presents its savings (M13): one place decides direction, text and amount.

export type SavingsView = {
  titleKey: "comparison.savings" | "comparison.extraCost";
  textKey:
    | "comparison.savingsGained"
    | "comparison.savingsLost"
    | "comparison.savingsSame"
    | "comparison.savingsUnknown";
  /** Arrow for more or less paid, null if there is nothing to point at. */
  icon: "arrow-down" | "arrow-up" | null;
  /** Zero and unknown have no amount: "gleich" or the hint already says it all. */
  showAmount: boolean;
};

const UNKNOWN: SavingsView = {
  titleKey: "comparison.savings",
  textKey: "comparison.savingsUnknown",
  icon: null,
  showAmount: false,
};
const SAME: SavingsView = { ...UNKNOWN, textKey: "comparison.savingsSame" };
const GAINED: SavingsView = {
  titleKey: "comparison.savings",
  textKey: "comparison.savingsGained",
  icon: "arrow-down",
  showAmount: true,
};
const LOST: SavingsView = {
  titleKey: "comparison.extraCost",
  textKey: "comparison.savingsLost",
  icon: "arrow-up",
  showAmount: true,
};

/** `savingsCents` as from `compareMonths`: positive is cheaper, null means a month has no data. */
export function savingsView(savingsCents: number | null): SavingsView {
  if (savingsCents === null) return UNKNOWN;
  if (savingsCents === 0) return SAME;
  return savingsCents > 0 ? GAINED : LOST;
}
