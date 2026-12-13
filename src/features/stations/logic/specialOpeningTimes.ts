// Special opening times (holidays, closures) from Tankerkönig's detail answer: one string per
// entry, "13.04.2017, 15:00:00 - 13.11.2017, 15:00:00: geschlossen". Times are German wall-clock
// times without an offset, so they are converted to instants with the EU summer-time rule.

export type SpecialOpeningTime = { start: Date; end: Date; text: string };

const MS_PER_HOUR = 3_600_000;
const WINTER_OFFSET_HOURS = 1; // CET
const SUMMER_OFFSET_HOURS = 2; // CEST
const MARCH = 2;
const OCTOBER = 9;
const SUNDAY = 0;
/** The EU switches at 01:00 UTC; the wall-clock hours below follow from the two offsets. */
const SWITCH_HOUR_UTC = 1;

/**
 * "TT.MM.JJJJ, HH:MM[:SS]", twice, joined by " - ", then ": text". Text may contain colons. The
 * space after the colon is required, else "10:00:" would be read as a time plus the text "00:".
 */
const TIMESTAMP = String.raw`(\d{2})\.(\d{2})\.(\d{4}),\s*(\d{2}):(\d{2})(?::(\d{2}))?`;
const OVERRIDE_PATTERN = new RegExp(
  String.raw`^\s*${TIMESTAMP}\s*-\s*${TIMESTAMP}\s*:\s+(.+?)\s*$`,
);
const TIMESTAMP_FIELDS = 6;

/** Bounds for foreign input: a longer entry is skipped, more entries than this are not shown. */
export const MAX_OVERRIDE_LENGTH = 200;
export const MAX_SPECIAL_ENTRIES = 10;

/** The shown text for a closure; the app translates exactly this word, other texts stay as sent. */
const CLOSED_TEXT = "geschlossen";

export function isClosedText(text: string): boolean {
  return text.trim().toLowerCase() === CLOSED_TEXT;
}

/** Last Sunday of the month at the given hour, as a wall-clock value in UTC milliseconds. */
function lastSundayMs(year: number, month: number, hour: number): number {
  // Day 0 of the next month is the last day of this one.
  const lastDay = new Date(Date.UTC(year, month + 1, 0));
  while (lastDay.getUTCDay() !== SUNDAY) lastDay.setUTCDate(lastDay.getUTCDate() - 1);
  return lastDay.getTime() + hour * MS_PER_HOUR;
}

function isSummerTime(wallMs: number, year: number): boolean {
  // Local wall time of the switch: 02:00 CET in March, 03:00 CEST in October.
  const start = lastSundayMs(year, MARCH, SWITCH_HOUR_UTC + WINTER_OFFSET_HOURS);
  const end = lastSundayMs(year, OCTOBER, SWITCH_HOUR_UTC + SUMMER_OFFSET_HOURS);
  return wallMs >= start && wallMs < end;
}

/** German wall-clock time to an instant; null for a day or time that does not exist. */
function toInstant(fields: readonly string[]): Date | null {
  const [day, month, year, hour, minute, second = 0] = fields.map(Number);
  const wall = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  const exists =
    wall.getUTCFullYear() === year &&
    wall.getUTCMonth() === month - 1 &&
    wall.getUTCDate() === day &&
    wall.getUTCHours() === hour &&
    wall.getUTCMinutes() === minute &&
    wall.getUTCSeconds() === second;
  if (!exists) return null;
  const offset = isSummerTime(wall.getTime(), year) ? SUMMER_OFFSET_HOURS : WINTER_OFFSET_HOURS;
  return new Date(wall.getTime() - offset * MS_PER_HOUR);
}

function parseEntry(entry: string): SpecialOpeningTime | null {
  if (entry.length > MAX_OVERRIDE_LENGTH) return null;
  const match = OVERRIDE_PATTERN.exec(entry);
  if (!match) return null;
  const fields = match.slice(1, 1 + 2 * TIMESTAMP_FIELDS).map((field) => field ?? "0");
  const start = toInstant(fields.slice(0, TIMESTAMP_FIELDS));
  const end = toInstant(fields.slice(TIMESTAMP_FIELDS));
  const text = match[1 + 2 * TIMESTAMP_FIELDS];
  if (!start || !end || end < start) return null;
  return { start, end, text };
}

/**
 * The entries that run now or start later (end after `now`), earliest start first. An entry
 * that cannot be read (or is too long) is skipped, the others stay; at most MAX_SPECIAL_ENTRIES.
 */
export function currentSpecialOpeningTimes(
  overrides: readonly string[],
  now: Date,
): SpecialOpeningTime[] {
  return overrides
    .flatMap((entry) => parseEntry(entry) ?? [])
    .filter(({ end }) => end.getTime() > now.getTime())
    .sort((a, b) => a.start.getTime() - b.start.getTime())
    .slice(0, MAX_SPECIAL_ENTRIES);
}
