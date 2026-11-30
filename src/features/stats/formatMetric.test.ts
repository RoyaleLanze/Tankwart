import { NO_VALUE } from "@/lib/format";

import { formatMetric, isYearMetric, METRIC_LABEL_KEY, YEAR_METRICS } from "./formatMetric";
import type { YearMetric } from "./logic/yearStats";

const SAMPLES: Record<YearMetric, [value: number, expected: string]> = {
  distanceKm: [1300, "1.300 km"],
  totalCents: [18240, "182,40 €"],
  avgPricePerLiterTenthCents: [1749, "1,749 €/L"],
  consumptionMlPer100Km: [6400, "6,4 L/100 km"],
};

// Units are joined with a non-breaking space; written as a normal space here for readability.
const readable = (text: string) => text.replace(/ /g, " ");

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

  it("narrows only real metrics", () => {
    expect(YEAR_METRICS.every(isYearMetric)).toBe(true);
    expect(isYearMetric("")).toBe(false);
    expect(isYearMetric("speed")).toBe(false);
  });
});
