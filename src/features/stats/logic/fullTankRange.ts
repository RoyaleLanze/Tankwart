// Range of a full tank for the home screen: tank capacity ÷ the 12-month average consumption
// (overview.ts). An estimate only: no "remaining range", the odometer is only known at refueling.

import { KM_PER_100_KM } from "@/features/refuelings/logic/consumption";

/** The range is rounded to this many km, so the estimate does not look more exact than it is. */
export const RANGE_ROUNDING_KM = 10;

/** Whole km, rounded to RANGE_ROUNDING_KM, or null without a usable average or tank size. */
export function fullTankRangeKm(
  tankCapacityMl: number,
  averageConsumptionMlPer100Km: number | null,
): number | null {
  if (averageConsumptionMlPer100Km === null || !Number.isFinite(averageConsumptionMlPer100Km)) {
    return null;
  }
  if (
    averageConsumptionMlPer100Km <= 0 ||
    !Number.isFinite(tankCapacityMl) ||
    tankCapacityMl <= 0
  ) {
    return null;
  }
  const km = (tankCapacityMl * KM_PER_100_KM) / averageConsumptionMlPer100Km;
  const rounded = Math.round(km / RANGE_ROUNDING_KM) * RANGE_ROUNDING_KM;
  return rounded > 0 ? rounded : null;
}
