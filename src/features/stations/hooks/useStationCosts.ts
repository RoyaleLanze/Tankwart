import { useActiveVehicle } from "@/features/vehicles/hooks/useActiveVehicle";

import { type CostRoute, type CostsResult, resolveDetailCosts } from "../logic/detailCosts";
import type { StationDetail } from "../types";
import { useSavings } from "./useSavings";

/**
 * Tanken / Anfahrt / Gesamt of the open station (#100, ADR 0022): the same tank share, switch and
 * consumption as the list, so the numbers match. If there is nothing to show (no route from the
 * list, no active vehicle, fuel not sold here) the result says why. Null while the station loads.
 */
export function useStationCosts(
  station: StationDetail | undefined,
  route: CostRoute | null,
): CostsResult | null {
  const { settings, refill, detour } = useSavings(useActiveVehicle());
  if (!station) return null;
  return resolveDetailCosts(station.pricesTenthCents, route, {
    refill,
    tankSharePercent: settings.tankSharePercent,
    detour,
  });
}
