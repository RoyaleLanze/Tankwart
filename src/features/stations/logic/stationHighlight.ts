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
   * or the tank size is unknown. The value stays its own number, so a later detour cost (#100)
   * can be taken into account without touching the display.
   */
  savings: { cents: number; reference: SavingsReference } | null;
};

/**
 * Highlight for the fuel of the list, or null if no open station has a price for it.
 * `tankCapacityMl` is undefined without an active vehicle: the label stays, the savings go.
 */
export function stationHighlight(
  stations: readonly Station[],
  fuelType: FuelType,
  tankCapacityMl: number | undefined,
): StationHighlight | null {
  // The tank size only feeds the savings, so cheapestStation gets a size even when it is unknown.
  const result = cheapestStation(stations, fuelType, tankCapacityMl ?? 0);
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
    },
  };
}
