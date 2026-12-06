import { type Mutation, type QueryClient, useMutation } from "@tanstack/react-query";

import { loadUserId } from "@/features/auth/api/authApi";

import { createRefueling, getRefueling } from "../api/refuelingsApi";
import { isAlreadySaved } from "../logic/saveError";
import { SendError, sendErrorCodeOf, shouldRetrySend, toSendErrorCode } from "../logic/sendError";
import type { Refueling, RefuelingInput } from "../types";
import { refuelingsKey } from "./useRefuelings";

/** Saving from the open form: runs at once, no retry, the form shows the result. */
export const CREATE_REFUELING_MUTATION_KEY = ["refuelings", "create"] as const;

/**
 * Saving without network (ADR 0023): waits until the device is online, also across restarts,
 * because it is stored with the cache. Shown in the lists until it is sent.
 */
export const QUEUE_REFUELING_MUTATION_KEY = ["refuelings", "queue"] as const;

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

/** The refueling id in a mutation's variables; the cache types them as unknown. */
function idOf(variables: unknown): string | undefined {
  if (typeof variables !== "object" || variables === null || !("id" in variables)) return;
  return typeof variables.id === "string" ? variables.id : undefined;
}

function isQueued(mutation: Mutation): boolean {
  const [root, kind] = mutation.options.mutationKey ?? [];
  return root === QUEUE_REFUELING_MUTATION_KEY[0] && kind === QUEUE_REFUELING_MUTATION_KEY[1];
}

/**
 * Which mutations the persister stores: waiting and failed refuelings (a failed one stays visible
 * until the user fixes or discards it). Nothing else, and nothing that was sent.
 */
export function shouldPersistMutation(mutation: Mutation) {
  return isQueued(mutation) && mutation.state.status !== "success";
}

/**
 * Registers how both mutations save a refueling. It lives on the QueryClient instead of in a
 * closure in the screen, so it still exists when the screen is gone and after a restart. After
 * saving, the list is loaded again; returning the promise keeps the mutation pending until then.
 */
export function registerCreateRefuelingDefaults(queryClient: QueryClient): void {
  const onSuccess = (_row: Refueling, { vehicleId }: CreateRefuelingVariables) =>
    queryClient.invalidateQueries({ queryKey: refuelingsKey(vehicleId) });
  queryClient.setMutationDefaults(CREATE_REFUELING_MUTATION_KEY, {
    mutationFn: sendRefueling,
    onSuccess,
  });
  queryClient.setMutationDefaults(QUEUE_REFUELING_MUTATION_KEY, {
    mutationFn: sendRefueling,
    onSuccess,
    // Never sent for another user: it goes, instead of showing up as "not saved".
    onError: (error, { id }) => {
      if (sendErrorCodeOf(error) !== "foreignUser") return;
      const cache = queryClient.getMutationCache();
      const ofThisRefueling = (m: Mutation) => isQueued(m) && idOf(m.state.variables) === id;
      cache.findAll({ predicate: ofThisRefueling }).forEach((m) => cache.remove(m));
    },
    networkMode: "online",
    retry: shouldRetrySend,
    // A failed refueling stays until it is sent, fixed or discarded, not 5 minutes.
    gcTime: Number.POSITIVE_INFINITY,
  });
}

/**
 * Continues the waiting refuelings after the stored cache is restored. TanStack only continues
 * paused ones by itself; one that was being sent when the app ended is pending, not paused.
 * Offline it pauses again (networkMode "online").
 */
export function resumeQueuedRefuelings(queryClient: QueryClient): void {
  queryClient
    .getMutationCache()
    .findAll({ predicate: isQueued, status: "pending" })
    .forEach((mutation) => mutation.continue().catch(() => undefined));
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

/** Hands a new refueling over to be sent once the device is online: `mutate(variables)`. */
export function useQueueRefueling() {
  return useMutation<Refueling, Error, CreateRefuelingVariables>({
    mutationKey: QUEUE_REFUELING_MUTATION_KEY,
  });
}
