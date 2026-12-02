// What the year chart (M12) draws: one bar per month, marked when it is the highest or lowest.

import { monthOf, type MonthKey } from "./period";
import { metricValue, type MetricSummary, type YearMetric, type YearStats } from "./yearStats";

export type BarMark = "highest" | "lowest" | null;

/**
 * One bar. `value` is null for a month without refuelings: there is no bar to tap, so the chart
 * lets the user select such a month by its axis label.
 */
export type ChartBar = { month: MonthKey; value: number | null; mark: BarMark };

/** The bars of the chosen metric, with the months of `summary` marked. */
export function chartBars(
  stats: YearStats,
  metric: YearMetric,
  summary: MetricSummary,
): ChartBar[] {
  return stats.months.map((month) => ({
    month: month.month,
    value: metricValue(month, metric),
    mark: markOf(month.month, summary),
  }));
}

function markOf(month: MonthKey, summary: MetricSummary): BarMark {
  if (month === summary.highestMonth) return "highest";
  if (month === summary.lowestMonth) return "lowest";
  return null;
}

/** The year of an ISO date: "2026-11-30" → 2026. Throws on anything else (developer error). */
export function yearOf(isoDate: string): number {
  return Number(monthOf(isoDate).slice(0, "YYYY".length));
}

/**
 * Height (dp) of the axis label row the chart library uses without `xAxisLabelsHeight`: one line
 * of 18 (`xAxisTextNumberOfLines` 1 x 18; RenderBars.tsx in react-native-gifted-charts 1.4.83,
 * default from gifted-charts-core 0.1.85).
 */
export const DEFAULT_AXIS_LABEL_HEIGHT = 18;

/** Height of the axis label row: grows with the system font, never below the library default. */
export function axisLabelHeight(lineHeight: number, fontScale: number): number {
  return Math.max(DEFAULT_AXIS_LABEL_HEIGHT, Math.ceil(lineHeight * fontScale));
}
