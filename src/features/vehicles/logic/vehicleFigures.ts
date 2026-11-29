// Key figures on a vehicle card (M1, mockup 7.10): the current odometer and the average
// consumption. Units as in the database (ADR 0012): km, ml per 100 km.

import {
  averageConsumption,
  type ConsumptionInput,
  consumptionByRefueling,
  sortChronologically,
} from "@/features/refuelings/logic/consumption";

export type VehicleFigures = {
  /** Odometer of the latest refueling, or the initial one without a refueling (ADR 0012). */
  odometerKm: number;
  /** Full-tank method over all intervals (M7); null while there is no counted interval. */
  averageMlPer100Km: number | null;
};

/** The figures of one vehicle from all its refuelings in any order. */
export function vehicleFigures(
  initialOdometerKm: number,
  refuelings: readonly ConsumptionInput[],
): VehicleFigures {
  const latest = sortChronologically(refuelings).at(-1);
  return {
    odometerKm: latest?.odometerKm ?? initialOdometerKm,
    averageMlPer100Km: averageConsumption(consumptionByRefueling(refuelings).values()),
  };
}

/** What the card shows while the refuelings load or fail: the list itself never waits for them. */
export type VehicleFiguresState =
  { status: "loading" } | { status: "error" } | { status: "ready"; figures: VehicleFigures };
