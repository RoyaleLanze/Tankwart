// What refueling at a station costs including the drive there and back (#100, ADR 0022).
// Units as in the database: tenths of a cent per liter, ml, ml per 100 km; distances in meters.

import { KM_PER_100_KM } from "@/features/refuelings/logic/consumption";
import { homeOverview } from "@/features/stats/logic/overview";
import type { StatsInput } from "@/features/stats/logic/period";
import type { Vehicle } from "@/features/vehicles/types";
import { METERS_PER_KM } from "@/lib/units";

/** The detour is the way to the station and back home. */
export const ROUND_TRIP_FACTOR = 2;
/**
 * Tankerkönig gives the air-line distance; roads are longer. 1.3 is a common rule of thumb for
 * road distance against air line. In percent, so the calculation stays in whole numbers.
 */
export const ROAD_FACTOR_PERCENT = 130;
const PERCENT = 100;

/** What is filled up and how much the car burns on the way; null: consumption unknown. */
export type Refill = { volumeMl: number; consumptionMlPer100Km: number | null };

/**
 * Fuel burnt for the way to a station and back, rounded once to whole ml (at most half a ml off,
 * well below a tenth of a cent). Everything before the one division is a whole number.
 */
export function detourMl(distanceMeters: number, consumptionMlPer100Km: number): number {
  return Math.round(
    (distanceMeters * ROUND_TRIP_FACTOR * ROAD_FACTOR_PERCENT * consumptionMlPer100Km) /
      (PERCENT * KM_PER_100_KM * METERS_PER_KM),
  );
}

/**
 * Cost of the refill plus the detour fuel, both at this station's price, in ml × tenths of a
 * cent (a whole number from the whole ml of detourMl; callers round to cents once at the end). Without a consumption the detour
 * is not counted and the cost is the price alone.
 */
export function stationCost(
  priceTenthCents: number,
  distanceMeters: number,
  { volumeMl, consumptionMlPer100Km }: Refill,
): number {
  const detour =
    consumptionMlPer100Km === null ? 0 : detourMl(distanceMeters, consumptionMlPer100Km);
  return priceTenthCents * (volumeMl + detour);
}

/**
 * The consumption the detour is calculated with: the average of the last 12 months, the value
 * Home shows (homeOverview), else the manufacturer's value, else null (the detour is then left
 * out and the UI says so). `refuelings` is undefined while they load.
 */
export function detourConsumption(
  refuelings: readonly StatsInput[] | undefined,
  vehicle: Pick<Vehicle, "initialOdometerKm" | "manufacturerConsumptionMlPer100Km">,
  today: string,
): number | null {
  const average =
    refuelings &&
    homeOverview(refuelings, vehicle.initialOdometerKm, today).averageConsumptionMlPer100Km;
  return average ?? vehicle.manufacturerConsumptionMlPer100Km;
}
