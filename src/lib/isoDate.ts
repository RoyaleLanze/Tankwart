const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * "2026-11-18" → a Date at local midnight of that day, or null if the text is no real date
 * ("2026-02-30", "abc"). Built from the parts, never via `new Date("2026-11-18")`, which is UTC
 * and would be the day before in time zones west of Greenwich. The way back is todayIsoDate().
 */
export function isoDateToLocalDate(isoDate: string): Date | null {
  const match = ISO_DATE_PATTERN.exec(isoDate);
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(year, month - 1, day);
  // Rejects days that do not exist: new Date(2026, 1, 30) would become 2 March.
  const isSameDay =
    date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  return isSameDay ? date : null;
}
