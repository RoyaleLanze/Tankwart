import type { TextKey } from "@/lib/i18n";
import {
  formatConsumption,
  formatEuro,
  formatKm,
  formatPricePerLiterText,
  NO_VALUE,
} from "@/lib/format";

import type { YearMetric } from "./logic/yearStats";

/** The metrics in the order of the switch (M12). */
export const YEAR_METRICS: readonly YearMetric[] = [
  "distanceKm",
  "totalCents",
  "avgPricePerLiterTenthCents",
  "consumptionMlPer100Km",
];

/** Narrows a string from a UI control (e.g. the segmented buttons) to a metric. */
export function isYearMetric(value: string): value is YearMetric {
  return YEAR_METRICS.some((metric) => metric === value);
}

export const METRIC_LABEL_KEY: Record<YearMetric, TextKey> = {
  distanceKm: "yearChart.distance",
  totalCents: "yearChart.spending",
  avgPricePerLiterTenthCents: "yearChart.price",
  consumptionMlPer100Km: "yearChart.consumption",
};

const FORMATTERS: Record<YearMetric, (value: number) => string> = {
  distanceKm: formatKm,
  totalCents: formatEuro,
  avgPricePerLiterTenthCents: formatPricePerLiterText,
  consumptionMlPer100Km: formatConsumption,
};

/** A value of the chosen metric with its unit, or a dash for a month without one. */
export function formatMetric(metric: YearMetric, value: number | null): string {
  return value === null ? NO_VALUE : FORMATTERS[metric](value);
}
