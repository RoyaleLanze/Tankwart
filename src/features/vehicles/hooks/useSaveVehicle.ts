import { type QueryClient, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { loadUserId } from "@/features/auth/api/authApi";
import { useUserId } from "@/features/auth/hooks/sessionContext";
import { newId } from "@/lib/id";

import { createVehicle, updateVehicle } from "../api/vehiclesApi";
import { isAlreadySaved } from "../logic/saveError";
import { upsertVehicle } from "../logic/upsertVehicle";
import type { Vehicle, VehicleInput } from "../types";
import { VEHICLES_KEY } from "./useVehicles";

/** `userId` is the user the form was rendered for, i.e. who was signed in when saving started. */
type SaveVehicleVariables = { id: string; userId: string; input: VehicleInput };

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
 * False if someone else signed in while saving, or nobody is signed in. If the session cannot be
 * read (offline), the error is thrown: the save then fails visibly, and the retry of the same
 * form sends the same id, so it updates the stored vehicle instead of adding it twice.
 */
async function isStillSignedIn(userId: string): Promise<boolean> {
  return (await loadUserId()) === userId;
}

/**
 * Puts the stored vehicle into the cached list (added, or replaced so it never shows twice).
 * Only for the user who saved it: the answer can arrive after a sign-out, when the next user's
 * list is cached already (#218). For another user the list is loaded again instead, which
 * shows the vehicle to its owner only (RLS). A list still loading is cancelled
 * first: it may have started before the insert and would overwrite the list without it.
 */
async function showSavedVehicle(queryClient: QueryClient, vehicle: Vehicle, userId: string) {
  if (!(await isStillSignedIn(userId))) {
    return queryClient.invalidateQueries({ queryKey: VEHICLES_KEY });
  }
  await queryClient.cancelQueries({ queryKey: VEHICLES_KEY });
  // After a sign-out the list is no longer cached; then there is nothing to add the vehicle to.
  queryClient.setQueryData<Vehicle[]>(
    VEHICLES_KEY,
    (vehicles) => vehicles && upsertVehicle(vehicles, vehicle),
  );
}

/**
 * The mutation of the onboarding. Unlike useUpdateVehicle it does not reload the list on an
 * error: a reload that finds the vehicle would close the onboarding without any message and
 * with the old values.
 */
export function saveVehicleOptions(queryClient: QueryClient) {
  return {
    mutationFn: insertOrUpdate,
    onSuccess: (vehicle: Vehicle, { userId }: SaveVehicleVariables) =>
      showSavedVehicle(queryClient, vehicle, userId),
  };
}

/**
 * The mutation of "add another vehicle". After an error the list is loaded again: if the server
 * stored the vehicle although the app saw a timeout, the list shows it, and the user does not
 * add it a second time with a new form and a new id (#218). Here that is safe, because the list
 * already has vehicles, so no screen closes because of it.
 */
export function addVehicleOptions(queryClient: QueryClient) {
  return {
    ...saveVehicleOptions(queryClient),
    // Not returned: the mutation would wait for the reload, so offline the error shows late.
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: VEHICLES_KEY });
    },
  };
}

/**
 * Saves a new vehicle with an id made once per form (ADR 0017): every attempt of this form sends
 * the same one, so a repeated attempt is the same vehicle.
 */
function useSaveNewVehicle(options: ReturnType<typeof saveVehicleOptions>) {
  const [id] = useState(newId);
  const userId = useUserId();
  const { mutateAsync } = useMutation(options);
  return (input: VehicleInput) => mutateAsync({ id, userId, input });
}

/** Saves the first vehicle, in the onboarding. */
export function useSaveFirstVehicle() {
  return useSaveNewVehicle(saveVehicleOptions(useQueryClient()));
}

/** Saves another vehicle, in vehicles/new. */
export function useAddVehicle() {
  return useSaveNewVehicle(addVehicleOptions(useQueryClient()));
}
