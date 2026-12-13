// Special opening times (holidays, closures) from Tankerkönig's detail answer: one string per
// entry, "13.04.2017, 15:00:00 - 13.11.2017, 15:00:00: geschlossen". Times are German wall-clock
// times without an offset. They are read in the device time zone: the app is for Germany, and
// the screen formats dates in device time too, so what is shown equals what the API sent.

/** `isActive`: the entry has already started (it ends after `now`, see currentSpecialOpeningTimes). */
export type SpecialOpeningTime = { start: Date; end: Date; text: string; isActive: boolean };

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
export const MAX_OVERRIDE_LENGTH = 500;
export const MAX_SPECIAL_ENTRIES = 10;

/** The shown text for a closure; the app translates exactly this word, other texts stay as sent. */
const CLOSED_TEXT = "geschlossen";

export function isClosedText(text: string): boolean {
  return text.trim().toLowerCase() === CLOSED_TEXT;
}

/** Device-local time from the text fields; null for a day or time that does not exist. */
function toInstant(fields: readonly number[]): Date | null {
  const [day, month, year, hour, minute, second] = fields;
  const date = new Date(year, month - 1, day, hour, minute, second);
  // The round trip rejects "31.02." (rolls into March) and "25:00" (rolls into the next day).
  const exists =
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day &&
    date.getHours() === hour &&
    date.getMinutes() === minute &&
    date.getSeconds() === second;
  return exists ? date : null;
}

function parseEntry(entry: string): SpecialOpeningTime | null {
  if (entry.length > MAX_OVERRIDE_LENGTH) return null;
  const match = OVERRIDE_PATTERN.exec(entry);
  if (!match) return null;
  // A missing seconds group (undefined) means 0 seconds.
  const fields = match.slice(1, 1 + 2 * TIMESTAMP_FIELDS).map((field) => Number(field ?? 0));
  const start = toInstant(fields.slice(0, TIMESTAMP_FIELDS));
  const end = toInstant(fields.slice(TIMESTAMP_FIELDS));
  const text = match[1 + 2 * TIMESTAMP_FIELDS];
  if (!start || !end || end < start) return null;
  return { start, end, text, isActive: false };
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
    .slice(0, MAX_SPECIAL_ENTRIES)
    .map((entry) => ({ ...entry, isActive: entry.start.getTime() <= now.getTime() }));
}
