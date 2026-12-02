import type { RefuelingContext } from "./rules";

/** A complete date as the form writes it; shorter text is a date still being typed. */
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * The reading the user last saw before this refueling, shown as a hint at the odometer field:
 * the highest reading of the vehicle's other refuelings on or before the date, else the initial
 * odometer. Same-day refuelings count (the user may have just filled up). While the date is
 * not complete yet, all refuelings count, so the hint does not flicker while typing.
 * ISO dates compare correctly as strings.
 */
export function lastOdometerKm(
  refueledOn: string,
  {
    initialOdometerKm,
    otherRefuelings,
  }: Pick<RefuelingContext, "initialOdometerKm" | "otherRefuelings">,
): number {
  const isComplete = ISO_DATE.test(refueledOn);
  const readings = otherRefuelings
    .filter((other) => !isComplete || other.refueledOn <= refueledOn)
    .map((other) => other.odometerKm);
  return Math.max(initialOdometerKm, ...readings);
}
