// What the station list highlights (M10): the cheapest open station and, if there is
// something to save, what it saves against the nearest open one. Pure, built on cheapestStation.

import type { Station } from "../types";
import {
  cheapestStation,
  type FuelType,
  SAVINGS_TANK_SHARE_PERCENT,
  type TankSharePercent,
} from "./cheapestStation";
import type { Detour, DetourMode } from "./stationCost";

/** The station the savings are measured against; shown on the card as "ggü. Aral, 0,8 km". */
export type SavingsReference = { name: string; distanceMeters: number };

export type StationHighlight = {
  cheapestId: string;
  /**
   * "included": the cheapest counts the detour (ADR 0022), label "Günstigste inkl. Umweg".
   * Otherwise the label stays "Günstigste" and the savings line says why the detour is left
   * out: the user turned it off, or the consumption is unknown.
   */
  detour: DetourMode;
  /**
   * Null if there is nothing to claim: the cheapest is also the nearest (or as cheap as it),
   * or the tank size is unknown.
   */
  savings: { cents: number; reference: SavingsReference } | null;
};

/**
 * Highlight for the fuel of the list, or null if no open station has a price for it.
 * `tankCapacityMl` is undefined without an active vehicle: the label stays, the savings go.
 * With a counted detour the cheapest station is the one with the lowest cost including it.
 */
export function stationHighlight(
  stations: readonly Station[],
  fuelType: FuelType,
  tankCapacityMl: number | undefined,
  detour: Detour = { mode: "unknown", consumptionMlPer100Km: null },
  tankSharePercent: TankSharePercent = SAVINGS_TANK_SHARE_PERCENT,
): StationHighlight | null {
  // The tank size only feeds the savings, so cheapestStation gets a size even when it is unknown.
  // Without it the detour alone would decide, so then only the prices count.
  const consumption = tankCapacityMl === undefined ? null : detour.consumptionMlPer100Km;
  const result = cheapestStation(
    stations,
    fuelType,
    tankCapacityMl ?? 0,
    consumption,
    tankSharePercent,
  );
  if (!result) return null;
  const reference = stations.find((station) => station.id === result.nearestId);
  const { cheapestId } = result;
  // Without a tank size the detour was not counted, whatever was asked for.
  const mode = detour.mode === "included" && !result.detourIncluded ? "unknown" : detour.mode;
  if (tankCapacityMl === undefined || !reference || result.savingsCents <= 0) {
    return { cheapestId, detour: mode, savings: null };
  }
  return {
    cheapestId,
    detour: mode,
    savings: {
      cents: result.savingsCents,
      reference: { name: reference.name, distanceMeters: reference.distanceMeters },
    },
  };
}
