// What the detail of a station shows about the cost of a refill there (#100, ADR 0022):
// "Tanken / Anfahrt / Gesamt". Pure; the list passes distance and fuel on to the detail.

import { FUEL_TYPES } from "@/features/vehicles/logic/vehicleSchema";

import type { FuelType } from "./cheapestStation";
import {
  costBreakdown,
  detourMeters,
  type CostBreakdown,
  type Detour,
  type DetourMode,
  type Refill,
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
  /** The way there and back that the detour fuel is burnt on; null if the detour is not counted. */
  detourMeters: number | null;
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
    detourMeters: consumptionMlPer100Km === null ? null : detourMeters(distanceMeters),
  };
}

export type CostsUnavailableReason = "noRoute" | "noVehicle" | "fuelNotOffered";

/** The breakdown, or the reason there is none, so the detail can say it instead of hiding the block. */
export type CostsResult =
  | { status: "ok"; costs: DetailCosts; tankSharePercent: number }
  | { status: "unavailable"; reason: CostsUnavailableReason; fuelType: FuelType | null };

/** What the costs are calculated with: the refill (undefined without a vehicle), its share, the detour. */
export type CostInput = { refill: Refill | undefined; tankSharePercent: number; detour: Detour };

/**
 * The breakdown, or why there is none: no route (opened without the list, e.g. by a deep link),
 * no refill (no vehicle, so no tank size) or a station that does not sell the fuel.
 */
export function resolveDetailCosts(
  prices: Record<FuelType, number | null>,
  route: CostRoute | null,
  { refill, tankSharePercent, detour }: CostInput,
): CostsResult {
  if (!route) return { status: "unavailable", reason: "noRoute", fuelType: null };
  const { fuelType } = route;
  if (!refill) return { status: "unavailable", reason: "noVehicle", fuelType };
  const costs = detailCosts(prices, route, refill.volumeMl, detour);
  if (!costs) return { status: "unavailable", reason: "fuelNotOffered", fuelType };
  return { status: "ok", costs, tankSharePercent };
}
