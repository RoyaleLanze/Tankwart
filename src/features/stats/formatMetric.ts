import {
  formatConsumption,
  formatConsumptionSpoken,
  formatEuro,
  formatEuroSpoken,
  formatKm,
  formatKmSpoken,
  formatPricePerLiterSpoken,
  formatPricePerLiterText,
  NO_VALUE,
  type NoValueCause,
  speakNoValue,
} from "@/lib/format";
import type { TextKey } from "@/lib/i18n";

import type { YearMetric } from "./logic/yearStats";

/** The metrics in the order of the switch (M12). */
export const YEAR_METRICS: readonly YearMetric[] = [
  "distanceKm",
  "totalCents",
  "avgPricePerLiterTenthCents",
  "consumptionMlPer100Km",
];

export const METRIC_LABEL_KEY: Record<YearMetric, TextKey> = {
  distanceKm: "yearChart.distance",
  totalCents: "yearChart.spending",
  avgPricePerLiterTenthCents: "yearChart.price",
  consumptionMlPer100Km: "yearChart.consumption",
};

/** Only the metrics whose label is read badly have a spoken one ("Ø", "km"). */
export const METRIC_SPOKEN_LABEL_KEY: Partial<Record<YearMetric, TextKey>> = {
  distanceKm: "yearChart.distanceSpokenLabel",
  avgPricePerLiterTenthCents: "yearChart.priceSpokenLabel",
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

/** The values as TalkBack should read them: units in words, no "€/L" or lone "L". */
const SPOKEN_FORMATTERS: Record<YearMetric, (value: number) => string> = {
  distanceKm: formatKmSpoken,
  totalCents: formatEuroSpoken,
  avgPricePerLiterTenthCents: formatPricePerLiterSpoken,
  consumptionMlPer100Km: formatConsumptionSpoken,
};

/** The consumption is derived from several refuelings, the other figures only need one. */
const NO_VALUE_CAUSE: Record<YearMetric, NoValueCause> = {
  distanceKm: "noRefueling",
  totalCents: "noRefueling",
  avgPricePerLiterTenthCents: "noRefueling",
  consumptionMlPer100Km: "noData",
};

/** Like `formatMetric`, but for a screen reader: "keine Betankung" or, for consumption, "keine Daten". */
export function speakMetric(metric: YearMetric, value: number | null): string {
  return value === null ? speakNoValue(NO_VALUE_CAUSE[metric]) : SPOKEN_FORMATTERS[metric](value);
}
