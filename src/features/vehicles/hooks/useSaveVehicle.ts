import { useState } from "react";

import { newId } from "@/lib/id";

import { getVehicle } from "../api/vehiclesApi";
import {
  decideRetry,
  isAlreadySaved,
  type ReadBack,
  SavedButDiffersError,
} from "../logic/saveRetry";
import type { VehicleInput } from "../types";
import { useCacheVehicle, useCreateVehicle } from "./useVehicles";

/** Reads the row with this id; a failed read is a result, not an exception. */
async function readBack(id: string): Promise<ReadBack> {
  try {
    const vehicle = await getVehicle(id);
    return vehicle ? { kind: "found", vehicle } : { kind: "notFound" };
  } catch {
    return { kind: "failed" };
  }
}

/**
 * Saves a new vehicle with an id the form made once (ADR 0017); every attempt of this form
 * sends the same one. If the id already exists in the database although this form never got
 * the answer (lost response), the row is read back and compared with the input. Resolves if the
 * vehicle is stored with these values, throws SavedButDiffersError if it is stored with
 * others (the user's later changes are not overwritten), and throws the original error
 * otherwise. The row is cached whenever it exists, so the list shows what is really stored.
 */
export function useSaveVehicle() {
  const [id] = useState(newId);
  const { mutateAsync: createVehicle } = useCreateVehicle();
  const cacheVehicle = useCacheVehicle();

  return async function save(input: VehicleInput): Promise<void> {
    try {
      await createVehicle({ id, input });
    } catch (error) {
      if (!isAlreadySaved(error)) throw error;
      const stored = await readBack(id);
      if (stored.kind === "found") cacheVehicle(stored.vehicle);
      const decision = decideRetry(stored, input);
      if (decision === "differs") throw new SavedButDiffersError();
      if (decision === "failed") throw error;
    }
  };
}
