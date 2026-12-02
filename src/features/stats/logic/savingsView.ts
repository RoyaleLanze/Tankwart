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
  /** Absolute amount to show. Null at zero and without data: "gleich" or the hint says it all. */
  amountCents: number | null;
};

const UNKNOWN: SavingsView = {
  titleKey: "comparison.savings",
  textKey: "comparison.savingsUnknown",
  icon: null,
  amountCents: null,
};
const SAME: SavingsView = {
  titleKey: "comparison.savings",
  textKey: "comparison.savingsSame",
  icon: null,
  amountCents: null,
};

/** `savingsCents` as from `compareMonths`: positive is cheaper, null means a month has no data. */
export function savingsView(savingsCents: number | null): SavingsView {
  if (savingsCents === null) return UNKNOWN;
  if (savingsCents === 0) return SAME;
  const amountCents = Math.abs(savingsCents);
  if (savingsCents > 0) {
    return {
      titleKey: "comparison.savings",
      textKey: "comparison.savingsGained",
      icon: "arrow-down",
      amountCents,
    };
  }
  return {
    titleKey: "comparison.extraCost",
    textKey: "comparison.savingsLost",
    icon: "arrow-up",
    amountCents,
  };
}
