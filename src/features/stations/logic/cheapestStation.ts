// Cheapest open station and its savings against the nearest one (M10).
// Units as in the database: tenths of a cent per liter, ml, cents; distances in meters.

import type { Database } from "@/lib/database.types";
import { compareStrings } from "@/lib/compare";

import { costToCents, PERCENT, stationCost } from "./stationCost";

export type FuelType = Database["public"]["Enums"]["fuel_type"];

/** The fields of a station the comparison needs. A price is null if the station does not sell the fuel. */
export type StationPriceInput = {
  id: string;
  isOpen: boolean;
  distanceMeters: number;
  pricesTenthCents: Record<FuelType, number | null>;
};

/** The shares of the tank the user can choose to calculate the savings for (#100, ADR 0022). */
export const TANK_SHARE_OPTIONS_PERCENT = [25, 50, 80, 100] as const;
export type TankSharePercent = (typeof TANK_SHARE_OPTIONS_PERCENT)[number];
/** The savings refer to filling this share of the tank unless the user chose another (M10). */
export const SAVINGS_TANK_SHARE_PERCENT: TankSharePercent = 80;

export type CheapestStationResult = {
  cheapestId: string;
  /** Reference for the savings; can be the same station as the cheapest. */
  nearestId: string;
  /** The chosen share of the tank capacity, the volume the savings are calculated for. */
  volumeMl: number;
  /** Never negative; 0 if the nearest station is as cheap as the cheapest. */
  savingsCents: number;
  /** False without a consumption: then only the prices count, the detour is left out (ADR 0022). */
  detourIncluded: boolean;
};

export type Candidate = { id: string; distanceMeters: number; priceTenthCents: number };

/**
 * The open station where filling the share of the tank costs least, and what it saves against the
 * nearest open station. With a consumption the drive there and back counts for both (ADR 0022),
 * so a far cheap station can lose against a nearer one; without one only the prices count (M10).
 * Closed stations and stations without a price for the fuel are ignored, also as reference,
 * since one cannot refuel there. Null if no station is left.
 */
export function cheapestStation(
  stations: readonly StationPriceInput[],
  fuelType: FuelType,
  tankCapacityMl: number,
  consumptionMlPer100Km: number | null = null,
  tankSharePercent: TankSharePercent = SAVINGS_TANK_SHARE_PERCENT,
): CheapestStationResult | null {
  const candidates = openWithPrice(stations, fuelType);
  if (candidates.length === 0) return null;

  const volumeMl = savingsVolumeMl(tankCapacityMl, tankSharePercent);
  const refill = { volumeMl, consumptionMlPer100Km };
  const cost = (c: Candidate) => stationCost(c.priceTenthCents, c.distanceMeters, refill);
  // The price breaks ties of the cost. With an unknown tank size (0) the cost is the detour
  // alone, so the nearest station wins; stationHighlight passes no consumption then.
  const cheapest = [...candidates].sort(
    (a, b) => cost(a) - cost(b) || byPriceThenDistance(a, b),
  )[0];
  const nearest = [...candidates].sort(byDistanceThenPrice)[0];
  return {
    cheapestId: cheapest.id,
    nearestId: nearest.id,
    volumeMl,
    // The totals as the detail shows them, so list and detail agree to the cent (ADR 0022).
    savingsCents: costToCents(cost(nearest)) - costToCents(cost(cheapest)),
    detourIncluded: consumptionMlPer100Km !== null,
  };
}

/** The share of the tank in ml; integer math avoids float errors like 50000 * 0.8. */
export function savingsVolumeMl(
  tankCapacityMl: number,
  tankSharePercent: TankSharePercent,
): number {
  return Math.round((tankCapacityMl * tankSharePercent) / PERCENT);
}

/** The open stations that sell the fuel, with the price for it; closed ones cannot be refueled at. */
export function openWithPrice(
  stations: readonly StationPriceInput[],
  fuelType: FuelType,
): Candidate[] {
  const candidates: Candidate[] = [];
  for (const station of stations) {
    const priceTenthCents = station.pricesTenthCents[fuelType];
    if (!station.isOpen || priceTenthCents === null) continue;
    candidates.push({ id: station.id, distanceMeters: station.distanceMeters, priceTenthCents });
  }
  return candidates;
}

// Ties are broken by the other criterion and finally by id, so the result never depends on
// the order the API returned the stations in.
function byPriceThenDistance(a: Candidate, b: Candidate): number {
  return (
    a.priceTenthCents - b.priceTenthCents ||
    a.distanceMeters - b.distanceMeters ||
    compareStrings(a.id, b.id)
  );
}

function byDistanceThenPrice(a: Candidate, b: Candidate): number {
  return (
    a.distanceMeters - b.distanceMeters ||
    a.priceTenthCents - b.priceTenthCents ||
    compareStrings(a.id, b.id)
  );
}
