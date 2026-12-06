import { type QueryClient, useMutation } from "@tanstack/react-query";

import { loadUserId } from "@/features/auth/api/authApi";

import { createRefueling, getRefueling } from "../api/refuelingsApi";
import { isAlreadySaved } from "../logic/saveError";
import { SendError, toSendErrorCode } from "../logic/sendError";
import type { Refueling, RefuelingInput } from "../types";
import { refuelingsKey } from "./useRefuelings";

/** Saving from the open form: runs at once, no retry, the form shows the result. */
export const CREATE_REFUELING_MUTATION_KEY = ["refuelings", "create"] as const;

/**
 * Everything one attempt needs, and nothing from the screen: a mutation that was paused or
 * stored for later can only run again from its variables. `id` is a UUID created by the client
 * once per refueling, so a repeated attempt does not create a second row. `userId` is who
 * recorded it: it is only ever sent for that user.
 */
export type CreateRefuelingVariables = {
  id: string;
  userId: string;
  vehicleId: string;
  input: RefuelingInput;
};

/**
 * Inserts the row. If the id exists, an earlier attempt may have gone through without the app
 * seeing the answer: the row is read back. RLS only shows the user's own rows, so a hit is that
 * attempt (ADR 0017); without a hit the id belongs to someone else and the error stands.
 */
async function insertOrReadBack({ id, vehicleId, input }: CreateRefuelingVariables) {
  try {
    return await createRefueling(id, vehicleId, input);
  } catch (error) {
    if (!isAlreadySaved(error)) throw error;
    const row = await getRefueling(id);
    if (row) return row;
    throw error;
  }
}

/**
 * Sends a refueling, but only for the user who recorded it and never without a session. Every
 * failure becomes a SendError, so a stored failed attempt keeps its reason.
 */
async function sendRefueling(variables: CreateRefuelingVariables): Promise<Refueling> {
  try {
    if ((await loadUserId()) !== variables.userId) throw new SendError("foreignUser");
    return await insertOrReadBack(variables);
  } catch (error) {
    throw new SendError(toSendErrorCode(error));
  }
}

/**
 * Registers how a refueling is saved. It lives on the QueryClient instead of in a closure in the
 * screen, so it still exists when the screen is gone. After saving, the list is loaded again;
 * returning the promise keeps the mutation pending until then.
 */
export function registerCreateRefuelingDefaults(queryClient: QueryClient): void {
  queryClient.setMutationDefaults(CREATE_REFUELING_MUTATION_KEY, {
    mutationFn: sendRefueling,
    onSuccess: (_row: Refueling, { vehicleId }: CreateRefuelingVariables) =>
      queryClient.invalidateQueries({ queryKey: refuelingsKey(vehicleId) }),
  });
}

/**
 * Saves a new refueling from the form: `mutateAsync({ id, userId, vehicleId, input })`. Callers
 * must not pass their own `onSuccess`: it would replace the one from the defaults.
 */
export function useCreateRefueling() {
  return useMutation<Refueling, Error, CreateRefuelingVariables>({
    mutationKey: CREATE_REFUELING_MUTATION_KEY,
  });
}
