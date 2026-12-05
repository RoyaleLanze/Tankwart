// What the station list highlights (M10): the cheapest open station and, if there is
// something to save, what it saves against the nearest open one. Pure, built on cheapestStation.

import type { Station } from "../types";
import { cheapestStation, type FuelType } from "./cheapestStation";

/** The station the savings are measured against; shown on the card as "ggü. Aral, 0,8 km". */
export type SavingsReference = { name: string; distanceMeters: number };

export type StationHighlight = {
  cheapestId: string;
  /**
   * Null if there is nothing to claim: the cheapest is also the nearest (or as cheap as it),
   * or the tank size is unknown. `detourIncluded` is false without a consumption (ADR 0022):
   * the card then says the detour is not counted.
   */
  savings: { cents: number; reference: SavingsReference; detourIncluded: boolean } | null;
};

/**
 * Highlight for the fuel of the list, or null if no open station has a price for it.
 * `tankCapacityMl` is undefined without an active vehicle: the label stays, the savings go.
 * With a consumption the cheapest station is the one with the lowest cost including the detour.
 */
export function stationHighlight(
  stations: readonly Station[],
  fuelType: FuelType,
  tankCapacityMl: number | undefined,
  consumptionMlPer100Km: number | null = null,
): StationHighlight | null {
  // The tank size only feeds the savings, so cheapestStation gets a size even when it is unknown.
  // Without it the detour alone would decide, so then only the prices count.
  const consumption = tankCapacityMl === undefined ? null : consumptionMlPer100Km;
  const result = cheapestStation(stations, fuelType, tankCapacityMl ?? 0, consumption);
  if (!result) return null;
  const reference = stations.find((station) => station.id === result.nearestId);
  if (tankCapacityMl === undefined || !reference || result.savingsCents <= 0) {
    return { cheapestId: result.cheapestId, savings: null };
  }
  return {
    cheapestId: result.cheapestId,
    savings: {
      cents: result.savingsCents,
      reference: { name: reference.name, distanceMeters: reference.distanceMeters },
      detourIncluded: result.detourIncluded,
    },
  };
}
