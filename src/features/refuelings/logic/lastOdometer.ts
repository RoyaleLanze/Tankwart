import type { RefuelingContext } from "./rules";

/** A complete date as the form writes it; shorter text is a date still being typed. */
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export type LastOdometer = {
  km: number;
  /** Where the value comes from: a refueling, or the odometer entered with the vehicle. */
  source: "refueling" | "initial";
};

/**
 * The reading the user last saw before this refueling, shown as a hint at the odometer field:
 * the highest reading of the vehicle's other refuelings on or before the date, else the initial
 * odometer. Same-day refuelings count (<=, the user may have just filled up), although the
 * validation (ADR 0012) sets no same-day bound, so the hint can be above the allowed minimum.
 * While the date is not complete yet, all refuelings count, so the hint does not flicker
 * while typing. ISO dates compare correctly as strings.
 */
export function lastOdometer(
  refueledOn: string,
  {
    initialOdometerKm,
    otherRefuelings,
  }: Pick<RefuelingContext, "initialOdometerKm" | "otherRefuelings">,
): LastOdometer {
  const isComplete = ISO_DATE.test(refueledOn);
  const readings = otherRefuelings
    .filter((other) => !isComplete || other.refueledOn <= refueledOn)
    .map((other) => other.odometerKm);
  const highest = Math.max(initialOdometerKm, ...readings);
  const isFromRefueling = readings.length > 0 && Math.max(...readings) >= initialOdometerKm;
  return { km: highest, source: isFromRefueling ? "refueling" : "initial" };
}
