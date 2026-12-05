// What the detail of a station shows about the cost of a refill there (#100, ADR 0022):
// "Tanken / Anfahrt / Gesamt". Pure; the list passes distance and fuel on to the detail.

import { FUEL_TYPES } from "@/features/vehicles/logic/vehicleSchema";

import type { FuelType } from "./cheapestStation";
import {
  costBreakdown,
  detourMl,
  type CostBreakdown,
  type Detour,
  type DetourMode,
} from "./stationCost";

/** What the station list tells the detail: the fuel it was sorted for and how far the station is. */
export type CostRoute = { fuelType: FuelType; distanceMeters: number };

/**
 * Reads the route parameters (all strings). Null if one is missing or invalid, e.g. when the
 * detail was not opened from the list: without a distance there is no detour to show.
 */
export function parseCostRoute(
  distance: string | undefined,
  fuel: string | undefined,
): CostRoute | null {
  const fuelType = FUEL_TYPES.find((type) => type === fuel);
  const distanceMeters = distance === undefined || distance.trim() === "" ? NaN : Number(distance);
  if (!fuelType || !Number.isFinite(distanceMeters) || distanceMeters < 0) return null;
  return { fuelType, distanceMeters };
}

export type DetailCosts = CostBreakdown & {
  fuelType: FuelType;
  volumeMl: number;
  detour: DetourMode;
  /** Fuel burnt for the way there and back; null if the detour is not counted. */
  detourMl: number | null;
};

/** The breakdown for this station and fuel, or null if the station does not sell the fuel. */
export function detailCosts(
  prices: Record<FuelType, number | null>,
  { fuelType, distanceMeters }: CostRoute,
  volumeMl: number,
  detour: Detour,
): DetailCosts | null {
  const price = prices[fuelType];
  if (price === null) return null;
  const { consumptionMlPer100Km } = detour;
  return {
    ...costBreakdown(price, distanceMeters, { volumeMl, consumptionMlPer100Km }),
    fuelType,
    volumeMl,
    detour: detour.mode,
    detourMl:
      consumptionMlPer100Km === null ? null : detourMl(distanceMeters, consumptionMlPer100Km),
  };
}
