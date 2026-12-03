// Range of a full tank for the home screen: tank capacity ÷ the 12-month average consumption
// (overview.ts). An estimate only: no "remaining range", the odometer is only known at refueling.

/** Consumption is stated per 100 km. */
const KM_PER_CONSUMPTION_UNIT = 100;

/** The range is rounded to this many km, so the estimate does not look more exact than it is. */
export const RANGE_ROUNDING_KM = 10;

/** Whole km, rounded to RANGE_ROUNDING_KM, or null without a usable average or tank size. */
export function fullTankRangeKm(
  tankCapacityMl: number,
  averageConsumptionMlPer100Km: number | null,
): number | null {
  if (averageConsumptionMlPer100Km === null || averageConsumptionMlPer100Km <= 0) return null;
  if (!(tankCapacityMl > 0)) return null;
  const km = (tankCapacityMl * KM_PER_CONSUMPTION_UNIT) / averageConsumptionMlPer100Km;
  const rounded = Math.round(km / RANGE_ROUNDING_KM) * RANGE_ROUNDING_KM;
  return rounded > 0 ? rounded : null;
}
