// What the year chart (M12) draws: one bar per month, marked when it is the highest or lowest.

import { monthOf, type MonthKey, type MonthStats } from "./period";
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

/** What the header above the chart shows: the big number and the average below it (M12). */
export type HeaderFigures = {
  value: number | null;
  /** Null when it would only repeat `value`. */
  average: number | null;
  /** "month": average per month (km, spending); "year": the year's rate (price, consumption). */
  averageScope: "month" | "year";
};

/**
 * Without a selected month the year: the sum of km and spending, the rate of price and consumption;
 * a year without refuelings has no value at all (a dash, not "0 km"). With one, its value; the
 * average stays beside it for comparison, except a rate's, which is the year's value the header
 * already showed.
 */
export function headerFigures(
  summary: MetricSummary,
  metric: YearMetric,
  month: MonthStats | null,
): HeaderFigures {
  const isSum = summary.sum !== null;
  return {
    value: month === null ? yearValue(summary) : metricValue(month, metric),
    average: month === null && !isSum ? null : summary.average,
    averageScope: isSum ? "month" : "year",
  };
}

function yearValue(summary: MetricSummary): number | null {
  return summary.hasValues ? (summary.sum ?? summary.average) : null;
}

/** The year of an ISO date: "2026-11-30" → 2026. Throws on anything else (developer error). */
export function yearOf(isoDate: string): number {
  return Number(monthOf(isoDate).slice(0, "YYYY".length));
}

/**
 * Axis label row height (dp) the chart library uses without `xAxisLabelsHeight`: 1 line x 18
 * (RenderBars.tsx, react-native-gifted-charts 1.4.83; default lines from gifted-charts-core 0.1.85).
 */
export const DEFAULT_AXIS_LABEL_HEIGHT = 18;

/** Height of the axis label row: grows with the system font, never below the library default. */
export function axisLabelHeight(lineHeight: number, fontScale: number): number {
  return Math.max(DEFAULT_AXIS_LABEL_HEIGHT, Math.ceil(lineHeight * fontScale));
}

/**
 * The month a TalkBack increment (+1) or decrement (-1) selects. Without a selection, increment
 * starts at the first month and decrement at the last. At either end the selection stays. Without
 * bars there is nothing to select: the current selection stays.
 */
export function stepMonth(
  bars: readonly ChartBar[],
  selected: MonthKey | null,
  step: 1 | -1,
): MonthKey | null {
  if (bars.length === 0) return selected;
  const index = bars.findIndex((bar) => bar.month === selected);
  const start = step === 1 ? -1 : bars.length;
  const next = (index === -1 ? start : index) + step;
  return bars[Math.min(Math.max(next, 0), bars.length - 1)].month;
}

/** The selection after a tap on `tapped`: tapping the selected month clears the selection. */
export function toggleMonth(selected: MonthKey | null, tapped: MonthKey): MonthKey | null {
  return tapped === selected ? null : tapped;
}

export const SELECTED_BORDER_WIDTH = 2;
// The amber peak bar has 2.05:1 against the background; a 1 dp outline-strong border (3:1) closes the gap.
export const PEAK_BORDER_WIDTH = 1;

/** Border of a bar in dp: the selection wins over the peak outline, other bars have none. */
export function barBorder(
  mark: BarMark,
  isSelected: boolean,
): { width: number; emphasis: "selected" | "peak" | "none" } {
  if (isSelected) return { width: SELECTED_BORDER_WIDTH, emphasis: "selected" };
  if (mark === "highest") return { width: PEAK_BORDER_WIDTH, emphasis: "peak" };
  return { width: 0, emphasis: "none" };
}
