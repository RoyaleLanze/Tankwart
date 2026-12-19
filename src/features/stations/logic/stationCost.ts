// What refueling at a station costs including the drive there and back (#100, ADR 0022).
// Units as in the database: tenths of a cent per liter, ml, ml per 100 km; distances in meters.

import { KM_PER_100_KM } from "@/features/refuelings/logic/consumption";
import { homeOverview } from "@/features/stats/logic/overview";
import type { StatsInput } from "@/features/stats/logic/period";
import type { Vehicle } from "@/features/vehicles/types";
import { METERS_PER_KM, ML_TENTH_CENTS_PER_CENT } from "@/lib/units";

/** The detour is the way to the station and back home. */
export const ROUND_TRIP_FACTOR = 2;
/**
 * Tankerkönig gives the air-line distance; roads are longer. 1.3 is a common rule of thumb for
 * road distance against air line. In percent, so the calculation stays in whole numbers.
 */
export const ROAD_FACTOR_PERCENT = 130;

/** Divisor for whole-number percent math. */
export const PERCENT = 100;

/** Road distance of the whole detour in meters, unrounded: there and back, the air line stretched by roads. */
function exactDetourMeters(distanceMeters: number): number {
  return (distanceMeters * ROUND_TRIP_FACTOR * ROAD_FACTOR_PERCENT) / PERCENT;
}

/** The detour distance for display, rounded to whole meters. */
export function detourMeters(distanceMeters: number): number {
  return Math.round(exactDetourMeters(distanceMeters));
}

/** What is filled up and how much the car burns on the way; null: consumption unknown. */
export type Refill = { volumeMl: number; consumptionMlPer100Km: number | null };

/**
 * Fuel burnt for the way to a station and back, rounded once to whole ml (at most half a ml off,
 * well below a tenth of a cent). Built on the unrounded detour distance, so the displayed
 * meters never feed back into the cost.
 */
export function detourMl(distanceMeters: number, consumptionMlPer100Km: number): number {
  return Math.round(
    (exactDetourMeters(distanceMeters) * consumptionMlPer100Km) / (KM_PER_100_KM * METERS_PER_KM),
  );
}

/**
 * Cost of the refill plus the detour fuel, both at this station's price, in ml × tenths of a
 * cent (a whole number from the whole ml of detourMl; callers round to cents once at the end).
 * Without a consumption the detour is not counted and the cost is the price alone.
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

/** What the user chose with the switch "Umweg einrechnen"; stored on the device. */
export type DetourSetting = "on" | "off";

/**
 * Whether the detour counts and if not, why: the user turned it off, or the consumption is
 * unknown. The cards word the two differently (ADR 0022). Without a counted detour the
 * consumption is null.
 */
export type Detour =
  | { mode: "included"; consumptionMlPer100Km: number }
  | { mode: "off" | "unknown"; consumptionMlPer100Km: null };
export type DetourMode = Detour["mode"];

/** The switch wins: turned off, the detour is left out even if a consumption is known. */
export function resolveDetour(
  setting: DetourSetting,
  consumptionMlPer100Km: number | null,
): Detour {
  if (setting === "off") return { mode: "off", consumptionMlPer100Km: null };
  return consumptionMlPer100Km === null
    ? { mode: "unknown", consumptionMlPer100Km: null }
    : { mode: "included", consumptionMlPer100Km };
}

/** The refill at one station in cents; refill + detour = total, so the shown lines add up. */
export type CostBreakdown = { refillCents: number; detourCents: number; totalCents: number };

/** A cost in ml × tenths of a cent (as `stationCost`) in whole cents, as the detail shows it. */
export function costToCents(cost: number): number {
  return Math.round(cost / ML_TENTH_CENTS_PER_CENT);
}

/**
 * Splits `stationCost` for the detail view. The total is rounded once per station, and the list
 * savings are the difference of these totals (ADR 0022); the detour is what is left of the total
 * after the rounded refill, so the lines add up.
 */
export function costBreakdown(
  priceTenthCents: number,
  distanceMeters: number,
  refill: Refill,
): CostBreakdown {
  const refillCents = costToCents(priceTenthCents * refill.volumeMl);
  const totalCents = costToCents(stationCost(priceTenthCents, distanceMeters, refill));
  return { refillCents, detourCents: totalCents - refillCents, totalCents };
}
