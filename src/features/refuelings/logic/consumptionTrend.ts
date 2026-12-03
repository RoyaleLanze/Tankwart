// Trend of an interval consumption against the vehicle average, and the best value (#298).
// Only counted intervals (full-tank method, M7) take part; partial and uncounted refuelings
// have no interval consumption and get no insight.

import { averageConsumption, type RefuelingConsumption } from "./consumption";

/** Lower consumption is better: "better" means below the average. */
export type ConsumptionTrend = "better" | "worse" | "equal";

export type ConsumptionInsight = {
  trend: ConsumptionTrend;
  /** Lowest consumption of the vehicle; ties are all best. */
  isBest: boolean;
  /** The average the trend refers to, so the detail view can show it. */
  averageMlPer100Km: number;
};

/** A single interval is its own average and the best, so there is nothing to compare. */
export const MIN_INTERVALS_FOR_TREND = 2;
/** Deviation up to this share of the average counts as "equal" (a few percent is noise). */
export const TREND_TOLERANCE_PERCENT = 3;
const PERCENT = 100;

/** Trend of one interval against the average; whole ml, so no floating point at the border. */
export function compareToAverage(mlPer100Km: number, averageMlPer100Km: number): ConsumptionTrend {
  const deviation = (mlPer100Km - averageMlPer100Km) * PERCENT;
  const tolerance = averageMlPer100Km * TREND_TOLERANCE_PERCENT;
  if (Math.abs(deviation) <= tolerance) return "equal";
  return deviation < 0 ? "better" : "worse";
}

/** Insight per refueling id for the intervals of one vehicle; empty with fewer than two intervals. */
export function consumptionInsights(
  results: ReadonlyMap<string, RefuelingConsumption>,
): Map<string, ConsumptionInsight> {
  const intervals = [...results].flatMap(([id, result]) =>
    result.kind === "interval" ? [{ id, mlPer100Km: result.mlPer100Km }] : [],
  );
  const average = averageConsumption(results.values());
  const insights = new Map<string, ConsumptionInsight>();
  if (average === null || intervals.length < MIN_INTERVALS_FOR_TREND) return insights;

  const best = Math.min(...intervals.map((interval) => interval.mlPer100Km));
  for (const { id, mlPer100Km } of intervals) {
    insights.set(id, {
      trend: compareToAverage(mlPer100Km, average),
      isBest: mlPer100Km === best,
      averageMlPer100Km: average,
    });
  }
  return insights;
}
