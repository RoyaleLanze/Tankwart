// Search options and sort order of the station list (M9). Pure, so the screen only renders.

import { compareStrings } from "@/lib/compare";

import type { FuelType, StationPriceInput } from "./cheapestStation";
import { type Refill, stationCost } from "./stationCost";

/** The radii the user can choose (M9); the prices function accepts exactly these. */
export const RADIUS_OPTIONS_KM = [2, 5, 10, 25] as const;
export type RadiusKm = (typeof RADIUS_OPTIONS_KM)[number];
export const DEFAULT_RADIUS_KM: RadiusKm = 5;

/** "savings": by the cost of the refill including the detour (#100, ADR 0022). */
export type StationSortOrder = "price" | "distance" | "savings";
export const DEFAULT_SORT_ORDER: StationSortOrder = "price";

type Compare<T> = (a: T, b: T) => number;

/**
 * A new array sorted by price, distance or savings for the fuel. Stations without a price for
 * the fuel always come last, nearest first. By price and by savings, closed stations follow all
 * open ones. By savings the order is the cost of `refill` including the detour; without a refill
 * (no vehicle) or a consumption it is the price order. By distance, open and closed stations are
 * mixed: the list shows their open state (M9), the highlight is cheapestStation's job (M10).
 */
export function sortStations<T extends StationPriceInput>(
  stations: readonly T[],
  fuelType: FuelType,
  order: StationSortOrder,
  refill?: Refill,
): T[] {
  const comparators = comparatorsFor<T>(order, fuelType, refill);
  return [...stations].sort(
    (a, b) =>
      compareHasPrice(a, b, fuelType) ||
      comparators.reduce((result, compare) => result || compare(a, b), 0) ||
      compareStrings(a.id, b.id),
  );
}

function comparatorsFor<T extends StationPriceInput>(
  order: StationSortOrder,
  fuelType: FuelType,
  refill: Refill | undefined,
): Compare<T>[] {
  const price = (s: T) => s.pricesTenthCents[fuelType];
  const cost = (s: T) => {
    const value = price(s);
    return value === null || !refill ? null : stationCost(value, s.distanceMeters, refill);
  };
  const byClosed: Compare<T> = (a, b) => compareClosed(a, b, fuelType);
  const byPrice: Compare<T> = (a, b) => comparePrices(price(a), price(b));
  const byCost: Compare<T> = (a, b) => comparePrices(cost(a), cost(b));
  const byDistance: Compare<T> = (a, b) => a.distanceMeters - b.distanceMeters;
  if (order === "distance") return [byDistance, byPrice];
  // The price breaks ties of the cost, and decides alone without a refill (all costs null).
  return order === "savings"
    ? [byClosed, byCost, byPrice, byDistance]
    : [byClosed, byPrice, byDistance];
}

// Only called with both or neither price set. Stations without a price are sorted by distance only.
function compareClosed(a: StationPriceInput, b: StationPriceInput, fuelType: FuelType): number {
  return a.pricesTenthCents[fuelType] === null ? 0 : Number(!a.isOpen) - Number(!b.isOpen);
}

function compareHasPrice(a: StationPriceInput, b: StationPriceInput, fuelType: FuelType): number {
  return (
    Number(a.pricesTenthCents[fuelType] === null) - Number(b.pricesTenthCents[fuelType] === null)
  );
}

// Only called with both or neither price set, since compareHasPrice decides the other cases.
function comparePrices(a: number | null, b: number | null): number {
  return a === null || b === null ? 0 : a - b;
}

/** The next bigger radius for "Umkreis vergrößern", or null at the biggest one. */
export function nextRadius(current: RadiusKm): RadiusKm | null {
  const index = RADIUS_OPTIONS_KM.indexOf(current);
  return index === -1 ? null : (RADIUS_OPTIONS_KM[index + 1] ?? null);
}
