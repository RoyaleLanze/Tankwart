// Client-side filters of the history (M6 extension): by station and by period. They cut the
// entries of the finished sections instead of the refueling list, so each entry keeps the
// consumption it got from its neighbours, and a month header counts only what is listed.

import { compareGerman } from "@/lib/compare";
import { addMonths, monthOf, periodStats, type StatsInput } from "@/features/stats/logic/period";

import type { HistorySection } from "./history";
import { nameKey } from "./recentStations";

export const HISTORY_PERIODS = ["3m", "12m", "all"] as const;
export type HistoryPeriod = (typeof HISTORY_PERIODS)[number];
export const DEFAULT_HISTORY_PERIOD: HistoryPeriod = "all";

/** How many months back each period reaches, counted from today; "all" has no limit. */
const PERIOD_MONTHS: Record<Exclude<HistoryPeriod, "all">, number> = { "3m": 3, "12m": 12 };

/** Station filter value for "no filter"; real keys are never empty (blank names get none). */
export const ALL_STATIONS = "";

export type HistoryFilters = { stationKey: string; period: HistoryPeriod };
export const NO_HISTORY_FILTERS: HistoryFilters = {
  stationKey: ALL_STATIONS,
  period: DEFAULT_HISTORY_PERIOD,
};

type Listed = StatsInput & { stationName: string; syncState?: "pending" | "failed" };

export type StationOption = { key: string; name: string };

/**
 * The filters as they take effect: a station that is not in `stations` (its last refueling is
 * gone) counts as "all stations". Returns `filters` itself if nothing changes.
 */
export function effectiveFilters(
  filters: HistoryFilters,
  stations: readonly StationOption[],
): HistoryFilters {
  const known =
    filters.stationKey === ALL_STATIONS ||
    stations.some((station) => station.key === filters.stationKey);
  return known ? filters : { ...filters, stationKey: ALL_STATIONS };
}

/** True as soon as a filter narrows the list. */
export function isFiltering(filters: HistoryFilters): boolean {
  return filters.stationKey !== ALL_STATIONS || filters.period !== DEFAULT_HISTORY_PERIOD;
}

/** The name as shown: trimmed, inner runs of whitespace collapsed (like `nameKey`). */
function displayName(name: string): string {
  return name.trim().replace(/\s+/g, " ");
}

/**
 * The stations of the listed refuelings, each once by name (case and spacing do not make a new
 * one), sorted by name. The shown name is the one of the newest refueling. Blank names have none.
 */
export function historyStations(sections: readonly HistorySection<Listed>[]): StationOption[] {
  const byKey = new Map<string, string>();
  for (const { refueling } of sections.flatMap((section) => section.data)) {
    const key = nameKey(refueling.stationName);
    if (key !== "" && !byKey.has(key)) byKey.set(key, displayName(refueling.stationName));
  }
  return [...byKey]
    .map(([key, name]) => ({ key, name }))
    .sort((a, b) => compareGerman(a.name, b.name));
}

/**
 * First day of the period, "YYYY-MM-DD", or null for "all". Three months before 31 Dec is
 * 30 Sep: the day is cut to the length of the target month. The day itself is still inside.
 */
export function periodStart(period: HistoryPeriod, today: string): string | null {
  if (period === "all") return null;
  const target = addMonths(monthOf(today), -PERIOD_MONTHS[period]);
  const [year, month] = target.split("-").map(Number);
  const daysInTarget = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const day = Math.min(Number(today.slice(-2)), daysInTarget);
  return `${target}-${String(day).padStart(2, "0")}`;
}

/**
 * The sections reduced to the entries that match. Months without a match disappear; the figures
 * of a month are recounted over the remaining entries. Failed ones are rows only and count
 * nowhere (ADR 0023). Without a filter the sections come back as they are. The input is never
 * changed. `filters.stationKey` must be a normalised key as `historyStations` returns it (a
 * display name like "Shell Station" matches nothing).
 */
export function filterSections<T extends Listed>(
  sections: HistorySection<T>[],
  filters: HistoryFilters,
  today: string,
): HistorySection<T>[] {
  if (!isFiltering(filters)) return sections;
  const start = periodStart(filters.period, today);
  const matches = ({ refueling }: HistorySection<T>["data"][number]) =>
    (filters.stationKey === ALL_STATIONS ||
      nameKey(refueling.stationName) === filters.stationKey) &&
    (start === null || refueling.refueledOn >= start);
  return sections.flatMap((section) => {
    const data = section.data.filter(matches);
    if (data.length === 0) return [];
    const counted = data.filter((entry) => entry.refueling.syncState !== "failed");
    return [{ month: section.month, stats: periodStats(counted), data }];
  });
}
