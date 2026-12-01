import { useState } from "react";

import { newId } from "@/lib/id";

import { isAlreadySaved } from "../logic/saveError";
import type { VehicleInput } from "../types";
import { useCreateVehicle, useUpdateVehicle } from "./useVehicles";

/**
 * Saves a new vehicle with an id the form made once (ADR 0017); every attempt of this form sends
 * the same one. If the id exists already, an earlier attempt of this form went through although
 * the app never saw the answer. Then the vehicle is updated with the current form values, so a
 * change made after the timeout is not lost. A vehicle that belongs to someone else matches no
 * row (RLS), so that update fails like any other error.
 */
export function useSaveVehicle() {
  const [id] = useState(newId);
  const { mutateAsync: createVehicle } = useCreateVehicle();
  const { mutateAsync: updateVehicle } = useUpdateVehicle(id);

  return async function save(input: VehicleInput): Promise<void> {
    try {
      await createVehicle({ id, input });
    } catch (error) {
      if (!isAlreadySaved(error)) throw error;
      await updateVehicle(input);
    }
  };
}
