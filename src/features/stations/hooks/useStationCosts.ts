import { useActiveVehicle } from "@/features/vehicles/hooks/useActiveVehicle";
import { useVehicles } from "@/features/vehicles/hooks/useVehicles";

import { type CostRoute, type CostsResult, resolveDetailCosts } from "../logic/detailCosts";
import type { StationDetail } from "../types";
import { useSavings } from "./useSavings";

/**
 * Tanken / Anfahrt / Gesamt of the open station (#100, ADR 0022): the same tank share, switch and
 * consumption as the list, so the numbers match. If there is nothing to show (no route from the
 * list, no vehicle, fuel not sold here) the result says why. Null while the station loads, and
 * while the vehicles load or failed to load: "add a vehicle" is only true for an empty list.
 */
export function useStationCosts(
  station: StationDetail | undefined,
  route: CostRoute | null,
): CostsResult | null {
  const noVehicles = useVehicles().data?.length === 0;
  const { settings, refill, detour } = useSavings(useActiveVehicle());
  if (!station) return null;
  const result = resolveDetailCosts(station.pricesTenthCents, route, {
    refill,
    tankSharePercent: settings.tankSharePercent,
    detour,
  });
  const vehicleUnknown = result.status === "unavailable" && result.reason === "noVehicle";
  return vehicleUnknown && !noVehicles ? null : result;
}
