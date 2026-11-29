import { useQueries } from "@tanstack/react-query";

import { refuelingsQuery } from "@/features/refuelings/hooks/useRefuelings";

import { type VehicleFiguresState, vehicleFigures } from "../logic/vehicleFigures";
import type { Vehicle } from "../types";

/**
 * Key figures per vehicle (same order as `vehicles`) for the vehicle list. One cached refueling
 * query per vehicle: the entries are the ones Home and the history use, so they are often
 * loaded already. A slow or failed query only changes the state of its own card, never the list.
 */
export function useVehicleFigures(vehicles: readonly Vehicle[]): VehicleFiguresState[] {
  const results = useQueries({ queries: vehicles.map((vehicle) => refuelingsQuery(vehicle.id)) });
  return results.map((result, index): VehicleFiguresState => {
    if (result.data) {
      return {
        status: "ready",
        figures: vehicleFigures(vehicles[index].initialOdometerKm, result.data),
      };
    }
    return { status: result.isError ? "error" : "loading" };
  });
}
