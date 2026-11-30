// Month choice of the comparison (M13): any month up to today's, never a future one.

import { addMonths, type MonthKey, monthOf } from "./period";

/** Moves a month by whole months, but not past today's month. */
export function shiftMonth(month: MonthKey, offset: number, today: string): MonthKey {
  const latest = monthOf(today);
  const shifted = addMonths(month, offset);
  return shifted > latest ? latest : shifted;
}

/** True if there is no later month to choose. */
export function isLatestMonth(month: MonthKey, today: string): boolean {
  return month >= monthOf(today);
}
