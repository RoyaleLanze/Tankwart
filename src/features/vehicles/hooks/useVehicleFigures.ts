import { useQueries } from "@tanstack/react-query";

import { refuelingsQuery } from "@/features/refuelings/hooks/useRefuelings";

import { type VehicleFiguresState, vehicleFigures } from "../logic/vehicleFigures";
import type { Vehicle } from "../types";

export type VehicleFiguresEntry = { state: VehicleFiguresState; retry: () => void };

const NOT_LOADED: VehicleFiguresEntry = { state: { status: "loading" }, retry: () => {} };

/**
 * Key figures of the vehicle list, looked up by vehicle id. One cached refueling query per
 * vehicle: the entries are the ones Home and the history use, so they are often loaded already.
 * A slow or failed query only changes the state of its own card, never the list.
 */
export function useVehicleFigures(vehicles: readonly Vehicle[]) {
  const results = useQueries({ queries: vehicles.map((vehicle) => refuelingsQuery(vehicle.id)) });
  const entries = new Map<string, VehicleFiguresEntry>();
  vehicles.forEach((vehicle, index) => {
    const result = results[index];
    const retry = () => void result.refetch();
    const state: VehicleFiguresState = result.data
      ? { status: "ready", figures: vehicleFigures(vehicle.initialOdometerKm, result.data) }
      : { status: result.isError ? "error" : "loading" };
    entries.set(vehicle.id, { state, retry });
  });
  return (vehicleId: string) => entries.get(vehicleId) ?? NOT_LOADED;
}
