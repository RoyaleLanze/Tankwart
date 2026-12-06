// How much dearer a station is than the cheapest open one (#102). Units as in the database:
// tenths of a cent per liter.

import type { FuelType, StationPriceInput } from "./cheapestStation";

/**
 * The gap of each open station's price to the cheapest open price for the fuel, by station id.
 * Only stations that are dearer have an entry: the cheapest ones (a tie counts as cheapest) have
 * nothing to show. Closed stations and stations without a price for the fuel have none either,
 * since one cannot refuel there and they must not set the reference. The gap is the pure price
 * difference, whatever the detour does to the ranking (ADR 0022).
 */
export function priceGaps(
  stations: readonly StationPriceInput[],
  fuelType: FuelType,
): ReadonlyMap<string, number> {
  const open: { id: string; priceTenthCents: number }[] = [];
  for (const { id, isOpen, pricesTenthCents } of stations) {
    const priceTenthCents = pricesTenthCents[fuelType];
    if (isOpen && priceTenthCents !== null) open.push({ id, priceTenthCents });
  }
  const cheapest = Math.min(...open.map((station) => station.priceTenthCents));
  const gaps = new Map<string, number>();
  for (const { id, priceTenthCents } of open) {
    if (priceTenthCents > cheapest) gaps.set(id, priceTenthCents - cheapest);
  }
  return gaps;
}
