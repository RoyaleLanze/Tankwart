import { useActiveVehicle } from "@/features/vehicles/hooks/useActiveVehicle";

import { type CostRoute, type DetailCosts, detailCosts } from "../logic/detailCosts";
import type { StationDetail } from "../types";
import { useSavings } from "./useSavings";

/**
 * Tanken / Anfahrt / Gesamt of the open station (#100, ADR 0022): the same tank share, switch and
 * consumption as the list, so the numbers match. Null while the station loads, without an active
 * vehicle (no tank size), without a route from the list (no distance) or if the station does
 * not sell the fuel.
 */
export function useStationCosts(
  station: StationDetail | undefined,
  route: CostRoute | null,
): DetailCosts | null {
  const { refill, detour } = useSavings(useActiveVehicle());
  if (!station || !route || !refill) return null;
  return detailCosts(station.pricesTenthCents, route, refill.volumeMl, detour);
}
