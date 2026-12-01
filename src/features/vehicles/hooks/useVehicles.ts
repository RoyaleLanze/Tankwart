import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { createVehicle, listVehicles, updateVehicle } from "../api/vehiclesApi";
import { upsertVehicle } from "../logic/upsertVehicle";
import type { Vehicle, VehicleInput } from "../types";

/** Cache key of the vehicle list (ADR 0008). Every change to a vehicle updates this entry. */
export const VEHICLES_KEY = ["vehicles"] as const;

/**
 * The signed-in user's vehicles. Loaded once and then served from the cache, so every screen
 * that calls this hook shares one request and one result. `enabled: false` waits for sign-in.
 */
export function useVehicles({ enabled = true } = {}) {
  return useQuery({ queryKey: VEHICLES_KEY, queryFn: listVehicles, enabled });
}

/**
 * Puts a stored vehicle into the cached list without a new request: added, or replaced if its
 * id is there already, so a repeated save never shows it twice. Only if the list is still
 * cached: after a sign-out during saving the cache is cleared, and the vehicle must not be
 * shown to the next user.
 */
export function useCacheVehicle() {
  const queryClient = useQueryClient();
  return (vehicle: Vehicle) =>
    queryClient.setQueryData<Vehicle[]>(
      VEHICLES_KEY,
      (vehicles) => vehicles && upsertVehicle(vehicles, vehicle),
    );
}

/**
 * Saves a new vehicle: `mutateAsync({ id, input })`. The id is a UUID the form made before the
 * first attempt (ADR 0017); useSaveVehicle handles repeated attempts.
 */
export function useCreateVehicle() {
  const cacheVehicle = useCacheVehicle();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: VehicleInput }) => createVehicle(id, input),
    onSuccess: cacheVehicle,
  });
}

/** Saves the edited values of one vehicle; the list keeps its order. */
export function useUpdateVehicle(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: VehicleInput) => updateVehicle(id, input),
    // Same as creating: the stored vehicle replaces the old one, only in a list still cached.
    onSuccess: (updated) =>
      queryClient.setQueryData<Vehicle[]>(VEHICLES_KEY, (vehicles) =>
        vehicles?.map((vehicle) => (vehicle.id === updated.id ? updated : vehicle)),
      ),
    // The list may be out of date, e.g. the vehicle was deleted on another device. Reloading it
    // lets the edit screen show that, instead of failing again with the same error.
    onError: () => queryClient.invalidateQueries({ queryKey: VEHICLES_KEY }),
  });
}
