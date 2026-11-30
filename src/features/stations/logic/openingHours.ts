// Opening times of a station prepared for display. Tankerkönig sends one entry per period
// ({ text: "Mo-Fr", start: "06:00:00", end: "22:00:00" }); the days text is already German.
import type { OpeningTime } from "../types";

export type OpeningHoursRow = {
  /** The days as Tankerkönig names them, e.g. "Mo-Fr" or "Sa, So". */
  days: string;
  /** One or more periods of these days, sorted by start, e.g. ["06:00–12:00", "14:00–22:00"]. */
  ranges: string[];
};

export type OpeningHours =
  { kind: "wholeDay" } | { kind: "unknown" } | { kind: "rows"; rows: OpeningHoursRow[] };

const RANGE_SEPARATOR = "–";
const MIDNIGHT = "00:00";
const END_OF_DAY = "24:00";

/** "06:00:00" → "06:00" */
function toHoursAndMinutes(time: string): string {
  return time.slice(0, MIDNIGHT.length);
}

/** An end at midnight closes at the end of the day: "00:00" would read as before the start. */
function toEnd(time: string): string {
  const end = toHoursAndMinutes(time);
  return end === MIDNIGHT ? END_OF_DAY : end;
}

/**
 * Groups the periods by their days text, in the order the days first appear. `wholeDay` (open
 * around the clock) wins over any times; without either the times are unknown.
 */
export function prepareOpeningHours(
  openingTimes: readonly OpeningTime[],
  wholeDay: boolean,
): OpeningHours {
  if (wholeDay) return { kind: "wholeDay" };
  if (openingTimes.length === 0) return { kind: "unknown" };

  const periodsByDays = new Map<string, { start: string; end: string }[]>();
  for (const { text, start, end } of openingTimes) {
    const periods = periodsByDays.get(text) ?? [];
    periods.push({ start: toHoursAndMinutes(start), end: toEnd(end) });
    periodsByDays.set(text, periods);
  }
  const rows = [...periodsByDays].map(([days, periods]) => ({
    days,
    ranges: periods
      .sort((a, b) => a.start.localeCompare(b.start))
      .map(({ start, end }) => `${start}${RANGE_SEPARATOR}${end}`),
  }));
  return { kind: "rows", rows };
}
