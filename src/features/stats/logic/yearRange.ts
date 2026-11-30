// Year choice of the statistics (M12): from the year of the first refueling up to the current year.

import { yearOf } from "./yearChart";

/** Both years included. */
export type YearRange = { first: number; last: number };

/** Year of the oldest refueling, or undefined without refuelings. */
export function firstRefuelingYear(
  refuelings: readonly { refueledOn: string }[],
): number | undefined {
  if (refuelings.length === 0) return undefined;
  return Math.min(...refuelings.map((refueling) => yearOf(refueling.refueledOn)));
}

/** The years to choose from; without refuelings (or one dated ahead) only the current year. */
export function yearRange(firstYear: number | undefined, currentYear: number): YearRange {
  return { first: Math.min(firstYear ?? currentYear, currentYear), last: currentYear };
}

/** The nearest year inside the range, e.g. after a vehicle switch or a new year. */
export function clampYear(year: number, range: YearRange): number {
  return Math.min(Math.max(year, range.first), range.last);
}

/** Moves a year by whole years, but stays inside the range. */
export function shiftYear(year: number, offset: number, range: YearRange): number {
  return clampYear(year + offset, range);
}

/** True if a step of `offset` years leads to another year inside the range. */
export function canShiftYear(year: number, offset: number, range: YearRange): boolean {
  return shiftYear(year, offset, range) !== year;
}
