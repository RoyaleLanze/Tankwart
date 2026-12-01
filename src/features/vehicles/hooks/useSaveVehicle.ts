import { type QueryClient, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { newId } from "@/lib/id";

import { createVehicle, updateVehicle } from "../api/vehiclesApi";
import { isAlreadySaved } from "../logic/saveError";
import { upsertVehicle } from "../logic/upsertVehicle";
import type { Vehicle, VehicleInput } from "../types";
import { VEHICLES_KEY } from "./useVehicles";

type SaveVehicleVariables = { id: string; input: VehicleInput };

/**
 * Inserts the vehicle. If its id exists already, an earlier attempt of the same form went
 * through although the app never saw the answer (ADR 0017); then the vehicle is updated with
 * the current values, so a change made after the timeout is not lost. A vehicle of someone else
 * matches no row (RLS), so that update fails like any other error.
 */
async function insertOrUpdate({ id, input }: SaveVehicleVariables): Promise<Vehicle> {
  try {
    return await createVehicle(id, input);
  } catch (error) {
    if (!isAlreadySaved(error)) throw error;
    return updateVehicle(id, input);
  }
}

/**
 * The mutation of the new-vehicle forms. Unlike useUpdateVehicle it does not reload the list on
 * an error: a reload that finds the vehicle would close the onboarding without any message and
 * with the old values. The stored vehicle is put into the cached list (added, or replaced so it
 * never shows twice), but only if the list is still cached: after a sign-out during saving the
 * cache is cleared, and the vehicle must not be shown to the next user.
 */
export function saveVehicleOptions(queryClient: QueryClient) {
  return {
    mutationFn: insertOrUpdate,
    onSuccess: (vehicle: Vehicle) =>
      queryClient.setQueryData<Vehicle[]>(
        VEHICLES_KEY,
        (vehicles) => vehicles && upsertVehicle(vehicles, vehicle),
      ),
  };
}

/**
 * Saves a new vehicle with an id made once per form (ADR 0017): every attempt of this form sends
 * the same one, so a repeated attempt is the same vehicle.
 */
export function useSaveVehicle() {
  const [id] = useState(newId);
  const { mutateAsync } = useMutation(saveVehicleOptions(useQueryClient()));
  return (input: VehicleInput) => mutateAsync({ id, input });
}
