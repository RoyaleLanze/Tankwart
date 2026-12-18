// The figures of the month comparison (M13) in display order: which value, its label and how it
// is formatted and spoken. The same formatters serve the values and the (absolute) differences.
import {
  formatConsumption,
  formatConsumptionSpoken,
  formatCostPerKm,
  formatCostPerKmSpoken,
  formatEuro,
  formatEuroSpoken,
  formatKm,
  formatKmSpoken,
  formatLiters,
  formatLitersSpoken,
  formatPricePerLiterSpoken,
  formatPricePerLiterText,
  type NoValueCause,
} from "@/lib/format";
import type { TextKey } from "@/lib/i18n";

import type { MonthDelta } from "./logic/monthComparison";

export type ComparisonMetric = {
  figure: keyof MonthDelta;
  labelKey: TextKey;
  /** Spoken instead of the label where it is read badly (the "Ø" sign); default: the label. */
  spokenLabelKey?: TextKey;
  format: (value: number) => string;
  /** The value as TalkBack should read it: units in words, no "Ø" or lone "L". */
  speak: (value: number) => string;
  /** What a missing value is spoken as: no refueling in the month, or not derivable. */
  noValueCause: NoValueCause;
};

export const COMPARISON_METRICS: readonly ComparisonMetric[] = [
  {
    figure: "avgPricePerLiterTenthCents",
    labelKey: "comparison.avgPrice",
    spokenLabelKey: "comparison.avgPriceSpokenLabel",
    format: formatPricePerLiterText,
    speak: formatPricePerLiterSpoken,
    noValueCause: "noRefueling",
  },
  {
    figure: "totalCents",
    labelKey: "comparison.spending",
    format: formatEuro,
    speak: formatEuroSpoken,
    noValueCause: "noRefueling",
  },
  {
    figure: "distanceKm",
    labelKey: "comparison.distance",
    spokenLabelKey: "comparison.distanceSpokenLabel",
    format: formatKm,
    speak: formatKmSpoken,
    noValueCause: "noRefueling",
  },
  {
    figure: "volumeMl",
    labelKey: "comparison.liters",
    format: formatLiters,
    speak: formatLitersSpoken,
    noValueCause: "noRefueling",
  },
  {
    figure: "consumptionMlPer100Km",
    labelKey: "comparison.consumption",
    spokenLabelKey: "comparison.consumptionSpokenLabel",
    format: formatConsumption,
    speak: formatConsumptionSpoken,
    noValueCause: "noData",
  },
  {
    figure: "costPerKmTenthCents",
    labelKey: "comparison.costPerKm",
    format: formatCostPerKm,
    speak: formatCostPerKmSpoken,
    noValueCause: "noData",
  },
];
