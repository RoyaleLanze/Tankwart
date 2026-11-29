// Key figures on a vehicle card (M1, mockup 7.10): the current odometer and the average
// consumption. Units as in the database (ADR 0012): km, ml per 100 km.

import {
  averageConsumption,
  type ConsumptionInput,
  consumptionByRefueling,
  sortChronologically,
} from "@/features/refuelings/logic/consumption";

/** The first full refueling is only the starting point, so one interval needs two (M7). */
export const MIN_FULL_REFUELINGS_FOR_AVERAGE = 2;

/** The average, or why there is none: the card shows a different hint for each reason. */
export type AverageFigure =
  | { kind: "value"; mlPer100Km: number }
  | { kind: "tooFewFullRefuelings" }
  // Two or more full refuelings, but every interval has a missed refueling in it.
  | { kind: "noCountedInterval" };

export type VehicleFigures = {
  /** Odometer of the latest refueling, or the initial one without a refueling (ADR 0012). */
  odometerKm: number;
  /** Full-tank method over all counted intervals (M7). */
  average: AverageFigure;
};

function averageFigure(refuelings: readonly ConsumptionInput[]): AverageFigure {
  const mlPer100Km = averageConsumption(consumptionByRefueling(refuelings).values());
  if (mlPer100Km !== null) return { kind: "value", mlPer100Km };
  const fullCount = refuelings.filter((refueling) => refueling.isFullTank).length;
  return fullCount < MIN_FULL_REFUELINGS_FOR_AVERAGE
    ? { kind: "tooFewFullRefuelings" }
    : { kind: "noCountedInterval" };
}

/** The figures of one vehicle from all its refuelings in any order. */
export function vehicleFigures(
  initialOdometerKm: number,
  refuelings: readonly ConsumptionInput[],
): VehicleFigures {
  const latest = sortChronologically(refuelings).at(-1);
  return {
    odometerKm: latest?.odometerKm ?? initialOdometerKm,
    average: averageFigure(refuelings),
  };
}

/** What the card shows while the refuelings load or fail: the list itself never waits for them. */
export type VehicleFiguresState =
  { status: "loading" } | { status: "error" } | { status: "ready"; figures: VehicleFigures };
