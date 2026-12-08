import {
  type Mutation,
  type QueryClient,
  useMutation,
  useMutationState,
} from "@tanstack/react-query";

import type { QueuedRefueling } from "../logic/mergePending";
import { decideRetry } from "../logic/retryDecision";
import { SendError, sendErrorCodeOf, shouldRetrySend } from "../logic/sendError";
import {
  type CreateRefuelingVariables,
  reloadListAfterSend,
  sendRefueling,
  type SentRefueling,
} from "./createRefuelingMutation";

/**
 * Saving without network (ADR 0023): waits until the device is online, also across restarts,
 * because it is stored with the cache.
 */
export const QUEUE_REFUELING_MUTATION_KEY = ["refuelings", "queue"] as const;

/** The refueling id in a mutation's variables; the cache types them as unknown. */
function idOf(variables: unknown): string | undefined {
  if (typeof variables !== "object" || variables === null || !("id" in variables)) return;
  return typeof variables.id === "string" ? variables.id : undefined;
}

function isQueued(mutation: Mutation): boolean {
  const [root, kind] = mutation.options.mutationKey ?? [];
  return root === QUEUE_REFUELING_MUTATION_KEY[0] && kind === QUEUE_REFUELING_MUTATION_KEY[1];
}

function queuedWithId(queryClient: QueryClient, id: string): Mutation[] {
  return queryClient
    .getMutationCache()
    .findAll({
      predicate: (mutation) => isQueued(mutation) && idOf(mutation.state.variables) === id,
    });
}

/**
 * Which mutations the persister stores: waiting and failed refuelings (a failed one stays until
 * the user fixes or discards it). Nothing else, and nothing that was sent.
 */
export function shouldPersistMutation(mutation: Mutation): boolean {
  return isQueued(mutation) && mutation.state.status !== "success";
}

/**
 * Sends a waiting refueling. Unlike in the form, nobody looks at a read-back row: if the id was
 * sent before with other values, the newer ones would be lost silently, so it counts as failed.
 * A retry that was already waiting when the queue was cleared (signing out) finds itself gone
 * and is never sent, also not when the same user signs in again.
 */
async function sendQueued(
  queryClient: QueryClient,
  variables: CreateRefuelingVariables,
): Promise<SentRefueling> {
  if (queuedWithId(queryClient, variables.id).length === 0) throw new SendError("foreignUser");
  const sent = await sendRefueling(variables);
  const { vehicleId, input } = variables;
  if (
    sent.wasReadBack &&
    decideRetry({ kind: "found", row: sent.row }, vehicleId, input) !== "saved"
  ) {
    throw new SendError("differs");
  }
  return sent;
}

/**
 * Registers how a waiting refueling is sent, on the QueryClient: a stored mutation can only run
 * again with a mutationFn registered before the cache is restored (functions are not stored).
 */
export function registerQueueRefuelingDefaults(queryClient: QueryClient): void {
  queryClient.setMutationDefaults(QUEUE_REFUELING_MUTATION_KEY, {
    mutationFn: (variables: CreateRefuelingVariables) => sendQueued(queryClient, variables),
    // Once the reloaded list has it, the sent one leaves the queue; with gcTime Infinity it
    // would otherwise stay in memory until the app ends.
    onSuccess: async (sent, variables) => {
      await reloadListAfterSend(queryClient)(sent, variables);
      const cache = queryClient.getMutationCache();
      queuedWithId(queryClient, variables.id).forEach((mutation) => cache.remove(mutation));
    },
    // Never sent for another user: it goes at once instead of being stored as failed.
    onError: (error, { id }) => {
      if (sendErrorCodeOf(error) !== "foreignUser") return;
      const cache = queryClient.getMutationCache();
      queuedWithId(queryClient, id).forEach((mutation) => cache.remove(mutation));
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

/** A waiting or failed queued refueling, as the lists need it. */
function toQueuedRefueling(mutation: Mutation): QueuedRefueling {
  // Only useQueueRefueling writes under this key, always with these variables.
  const { id, userId, vehicleId, input } = mutation.state.variables as CreateRefuelingVariables;
  const failed = mutation.state.status === "error";
  return {
    id,
    userId,
    vehicleId,
    input,
    syncState: failed ? "failed" : "pending",
    syncError: failed ? sendErrorCodeOf(mutation.state.error) : null,
    queuedAt: mutation.state.submittedAt,
  };
}

/**
 * All refuelings in the queue that wait (also paused, offline) or failed, of every user; the
 * caller keeps only its own (mergePending). Sent ones are left out, the server list has them.
 */
export function useQueuedRefuelings(): QueuedRefueling[] {
  return useMutationState({
    filters: {
      predicate: (mutation) =>
        isQueued(mutation) &&
        (mutation.state.status === "pending" || mutation.state.status === "error"),
    },
    select: toQueuedRefueling,
  });
}

/** Hands a new refueling over to be sent once the device is online: `mutate(variables)`. */
export function useQueueRefueling() {
  return useMutation<SentRefueling, SendError, CreateRefuelingVariables>({
    mutationKey: QUEUE_REFUELING_MUTATION_KEY,
  });
}
