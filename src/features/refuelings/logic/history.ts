// Grouping of the history (M6): one section per calendar month, newest month first, newest
// refueling first within a month. The figures come from the statistics logic, so the history
// and the statistics never disagree about a month.

import {
  monthOf,
  type MonthKey,
  type PeriodStats,
  periodStats,
  type StatsEntry,
  type StatsInput,
  statsEntries,
} from "@/features/stats/logic/period";

import { compareNewestFirst } from "./mergePending";

export type HistorySection<T extends StatsInput = StatsInput> = {
  month: MonthKey;
  /** Key figures of the month; the header shows count, liters and cost. */
  stats: PeriodStats;
  /** The entries of the month; named `data` because SectionList expects that. */
  data: StatsEntry<T>[];
};

/**
 * All refuelings of one vehicle (any order) as sections. Each entry keeps its consumption
 * result (`consumption.kind`: interval, start, partial, notCounted) for the badge in the list.
 */
export function historySections<T extends StatsInput>(
  refuelings: readonly T[],
  initialOdometerKm: number,
): HistorySection<T>[] {
  const byMonth = new Map<MonthKey, StatsEntry<T>[]>();
  // Oldest first, reversed: the first month the loop meets is the newest one, and a Map keeps
  // insertion order, so the sections come out newest first without a second sort.
  for (const entry of statsEntries(refuelings, initialOdometerKm).reverse()) {
    const entries = byMonth.get(entry.month) ?? [];
    entries.push(entry);
    byMonth.set(entry.month, entries);
  }
  return [...byMonth].map(([month, data]) => ({ month, stats: periodStats(data), data }));
}

/**
 * The sections with refuelings that failed to be sent (ADR 0023) added as rows. They count
 * nowhere: the month figures stay as they are, and they have no km and no consumption. A month
 * with only failed ones gets a section with empty figures. Without any, `sections` comes back
 * as it is.
 */
export function withFailedEntries<T extends StatsInput>(
  sections: HistorySection<T>[],
  failed: readonly T[],
): HistorySection<T>[] {
  if (failed.length === 0) return sections;
  const byMonth = new Map(sections.map((section) => [section.month, [...section.data]]));
  for (const refueling of failed) {
    const month = monthOf(refueling.refueledOn);
    const entry = { refueling, month, distanceKm: 0, consumption: undefined };
    byMonth.set(month, [...(byMonth.get(month) ?? []), entry]);
  }
  const statsOf = new Map(sections.map((section) => [section.month, section.stats]));
  return [...byMonth]
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .map(([month, data]) => ({
      month,
      stats: statsOf.get(month) ?? periodStats([]),
      data: data.sort((a, b) => compareNewestFirst(a.refueling, b.refueling)),
    }));
}

/** The entry with the given refueling id, or undefined if the history has none (deleted, old link). */
export function findEntry<T extends StatsInput>(
  sections: readonly HistorySection<T>[],
  refuelingId: string,
): StatsEntry<T> | undefined {
  return sections
    .flatMap((section) => section.data)
    .find((entry) => entry.refueling.id === refuelingId);
}

/** True for the very last entry of the whole history: the timeline line ends there. */
export function isLastEntry<T extends StatsInput>(
  sections: readonly HistorySection<T>[],
  section: HistorySection<T>,
  index: number,
): boolean {
  return section === sections[sections.length - 1] && index === section.data.length - 1;
}

/** How many of the newest refuelings the home screen lists. */
export const HOME_RECENT_COUNT = 2;

/** The newest `count` entries over all months, newest first (the sections are already sorted). */
export function latestEntries<T extends StatsInput>(
  sections: readonly HistorySection<T>[],
  count: number,
): StatsEntry<T>[] {
  return sections.flatMap((section) => section.data).slice(0, Math.max(0, count));
}
