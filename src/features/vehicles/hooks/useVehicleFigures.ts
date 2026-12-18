import { useQueries } from "@tanstack/react-query";

import { useUserId } from "@/features/auth/hooks/sessionContext";
import { useQueuedRefuelings } from "@/features/refuelings/hooks/queueRefuelingMutation";
import { refuelingsQuery } from "@/features/refuelings/hooks/refuelingsKey";
import { mergePending } from "@/features/refuelings/logic/mergePending";

import { type VehicleFiguresState, vehicleFigures } from "../logic/vehicleFigures";
import type { Vehicle } from "../types";

export type VehicleFiguresEntry = { state: VehicleFiguresState; retry: () => void };

const NOT_LOADED: VehicleFiguresEntry = { state: { status: "loading" }, retry: () => {} };

/**
 * Key figures of the vehicle list, looked up by vehicle id. One cached refueling query per
 * vehicle: the entries are the ones Home and the history use, so they are often loaded already.
 * A slow or failed query only changes the state of its own card, never the list. Refuelings
 * recorded offline that still wait count like stored ones, as on Home, in the history and in
 * the statistics (ADR 0023); they are merged in from the queue on every read. Failed ones do not.
 * `refreshFailed` is true when a reload failed while the old data of that card is still shown
 * (M15); `retryFailed` reloads exactly those. A card without any data has its own error and retry.
 */
export function useVehicleFigures(vehicles: readonly Vehicle[]) {
  const userId = useUserId();
  const queued = useQueuedRefuelings();
  const results = useQueries({ queries: vehicles.map((vehicle) => refuelingsQuery(vehicle.id)) });
  const failedReloads = results.filter((result) => result.isError && result.data !== undefined);
  const entries = new Map<string, VehicleFiguresEntry>();
  vehicles.forEach((vehicle, index) => {
    const result = results[index];
    const retry = () => void result.refetch();
    const refuelings =
      result.data && mergePending(result.data, queued, { userId, vehicleId: vehicle.id });
    const state: VehicleFiguresState = refuelings
      ? { status: "ready", figures: vehicleFigures(vehicle.initialOdometerKm, refuelings) }
      : { status: result.isError ? "error" : "loading" };
    entries.set(vehicle.id, { state, retry });
  });
  return {
    figuresOf: (vehicleId: string) => entries.get(vehicleId) ?? NOT_LOADED,
    refreshFailed: failedReloads.length > 0,
    retryFailed: () => Promise.all(failedReloads.map((result) => result.refetch())),
  };
}
