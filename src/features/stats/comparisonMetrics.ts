// The figures of the month comparison (M13) in display order: which value, its label and how it
// is formatted. The same formatter shows the values and the (absolute) differences.
import {
  formatConsumption,
  formatCostPerKm,
  formatEuro,
  formatKm,
  formatLiters,
  formatPricePerLiterText,
} from "@/lib/format";
import type { TextKey } from "@/lib/i18n";

import type { MonthDelta } from "./logic/monthComparison";

export type ComparisonMetric = {
  figure: keyof MonthDelta;
  labelKey: TextKey;
  format: (value: number) => string;
};

export const COMPARISON_METRICS: readonly ComparisonMetric[] = [
  {
    figure: "avgPricePerLiterTenthCents",
    labelKey: "comparison.avgPrice",
    format: formatPricePerLiterText,
  },
  { figure: "totalCents", labelKey: "comparison.spending", format: formatEuro },
  { figure: "distanceKm", labelKey: "comparison.distance", format: formatKm },
  { figure: "volumeMl", labelKey: "comparison.liters", format: formatLiters },
  {
    figure: "consumptionMlPer100Km",
    labelKey: "comparison.consumption",
    format: formatConsumption,
  },
  { figure: "costPerKmTenthCents", labelKey: "comparison.costPerKm", format: formatCostPerKm },
];
