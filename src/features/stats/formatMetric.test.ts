import { NO_VALUE, speakNoValue } from "@/lib/format";
import { readable } from "@/lib/readableText";

import { COMPARISON_METRICS } from "./comparisonMetrics";
import { formatMetric, METRIC_LABEL_KEY, speakMetric, YEAR_METRICS } from "./formatMetric";
import type { YearMetric } from "./logic/yearStats";

const SAMPLES: Record<YearMetric, [value: number, expected: string]> = {
  distanceKm: [1300, "1.300 km"],
  totalCents: [18240, "182,40 €"],
  avgPricePerLiterTenthCents: [1749, "1,749 €/L"],
  consumptionMlPer100Km: [6400, "6,4 L/100 km"],
};

const SPOKEN_SAMPLES: Record<YearMetric, string> = {
  distanceKm: "1.300 Kilometer",
  totalCents: "182,40 Euro",
  avgPricePerLiterTenthCents: "1 Euro 74,9 Cent pro Liter",
  consumptionMlPer100Km: "6,4 Liter pro 100 Kilometer",
};

describe("formatMetric", () => {
  it.each(YEAR_METRICS)("%s: no value is a dash", (metric) => {
    expect(formatMetric(metric, null)).toBe(NO_VALUE);
  });

  it.each(YEAR_METRICS)("%s: formats a sample value with its unit", (metric) => {
    const [value, expected] = SAMPLES[metric];
    expect(readable(formatMetric(metric, value))).toBe(expected);
  });

  it("has a label for every metric", () => {
    expect(Object.keys(METRIC_LABEL_KEY).sort()).toEqual([...YEAR_METRICS].sort());
  });

  it.each([
    ["distanceKm", "keine Betankung"],
    ["totalCents", "keine Betankung"],
    ["avgPricePerLiterTenthCents", "keine Betankung"],
    ["consumptionMlPer100Km", "keine Daten"],
  ] as const)("%s: speaks no value as '%s'", (metric, expected) => {
    expect(speakMetric(metric, null)).toBe(expected);
  });

  it("speaks no value in the month comparison like in the year view", () => {
    for (const metric of YEAR_METRICS) {
      const compared = COMPARISON_METRICS.find(({ figure }) => figure === metric);
      expect(compared).toBeDefined();
      expect(speakNoValue(compared?.noValueCause ?? "noData")).toBe(speakMetric(metric, null));
    }
  });

  it.each(YEAR_METRICS)("%s: speaks a sample value with units in words", (metric) => {
    const [value] = SAMPLES[metric];
    expect(readable(speakMetric(metric, value))).toBe(SPOKEN_SAMPLES[metric]);
  });
});
