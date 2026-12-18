// Opening times of a station prepared for display. Tankerkönig sends one entry per period
// ({ text: "Mo-Fr", start: "06:00:00", end: "22:00:00" }); the days text is already German.
import type { OpeningTime } from "../types";

export type OpeningHoursRow = {
  /** The days as Tankerkönig names them, e.g. "Mo-Fr" or "Sa, So". */
  days: string;
  /** One or more periods of these days, sorted by start. */
  ranges: OpeningRange[];
};

/** "HH:MM" to "HH:MM"; an end at midnight is "24:00". */
export type OpeningRange = { start: string; end: string };

export type OpeningHours =
  { kind: "wholeDay" } | { kind: "unknown" } | { kind: "rows"; rows: OpeningHoursRow[] };

/** The day abbreviations Tankerkönig uses in its days text. */
export const WEEKDAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"] as const;
export type Weekday = (typeof WEEKDAYS)[number];

const WEEKDAY_PATTERN = new RegExp(`\\b(${WEEKDAYS.join("|")})\\b`, "g");
const RANGE_SEPARATOR = "–";
const MIDNIGHT = "00:00";
const END_OF_DAY = "24:00";

/** { start: "06:00", end: "22:00" } → "06:00–22:00" */
export function formatOpeningRange({ start, end }: OpeningRange): string {
  return `${start}${RANGE_SEPARATOR}${end}`;
}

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

  const periodsByDays = new Map<string, OpeningRange[]>();
  for (const { text, start, end } of openingTimes) {
    const periods = periodsByDays.get(text) ?? [];
    periods.push({ start: toHoursAndMinutes(start), end: toEnd(end) });
    periodsByDays.set(text, periods);
  }
  const rows = [...periodsByDays].map(([days, periods]) => ({
    days,
    ranges: periods.sort((a, b) => a.start.localeCompare(b.start)),
  }));
  return { kind: "rows", rows };
}

function isWeekday(text: string): text is Weekday {
  return WEEKDAYS.some((weekday) => weekday === text);
}

/**
 * "Mo-Fr" → "Mon-Fri": replaces the German abbreviations by the given names and leaves
 * everything else (separators, words such as "Feiertag") as Tankerkönig sent it. Only the seven
 * day abbreviations are translated; free text stays German on purpose (known limit).
 */
export function translateDays(days: string, names: Record<Weekday, string>): string {
  return days.replace(WEEKDAY_PATTERN, (token) => (isWeekday(token) ? names[token] : token));
}
