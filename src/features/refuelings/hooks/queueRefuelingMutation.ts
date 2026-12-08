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
  sendRefueling,
  type SentRefueling,
} from "./createRefuelingMutation";
import { refuelingsKey } from "./refuelingsKey";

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
  return queryClient.getMutationCache().findAll({
    predicate: (mutation) => isQueued(mutation) && idOf(mutation.state.variables) === id,
  });
}

function removeQueued(queryClient: QueryClient, id: string): void {
  const cache = queryClient.getMutationCache();
  queuedWithId(queryClient, id).forEach((mutation) => cache.remove(mutation));
}

/**
 * Loads the vehicle's list again, also if no screen shows it right now (invalidateQueries would
 * only mark it stale then). False if loading failed. A list that was never loaded has nothing
 * to refetch: it loads from the server when a screen needs it.
 */
async function reloadList(queryClient: QueryClient, vehicleId: string): Promise<boolean> {
  try {
    await queryClient.refetchQueries(
      { queryKey: refuelingsKey(vehicleId), type: "all" },
      { throwOnError: true },
    );
    return true;
  } catch {
    return false;
  }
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
    // would otherwise stay in memory until the app ends. If reloading fails, it stays and is
    // still shown as waiting, so it never disappears; the next loaded list hides it by its id.
    onSuccess: async (_sent, { id, vehicleId }) => {
      if (await reloadList(queryClient, vehicleId)) removeQueued(queryClient, id);
    },
    // Never sent for another user: it goes at once instead of being stored as failed. One that
    // differs goes too: the server list shows the stored row with that id, so it would never show.
    onError: (error, { id }) => {
      const code = sendErrorCodeOf(error);
      if (code === "foreignUser" || code === "differs") removeQueued(queryClient, id);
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

/** A queued refueling as the lists need it: failed, or waiting (also sent, see below). */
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
 * All refuelings in the queue, of every user; the caller keeps only its own (mergePending). A
 * sent one is still here only if the list could not be reloaded; it counts as waiting until the
 * server list has it.
 */
export function useQueuedRefuelings(): QueuedRefueling[] {
  return useMutationState({ filters: { predicate: isQueued }, select: toQueuedRefueling });
}

/** Hands a new refueling over to be sent once the device is online: `mutate(variables)`. */
export function useQueueRefueling() {
  return useMutation<SentRefueling, SendError, CreateRefuelingVariables>({
    mutationKey: QUEUE_REFUELING_MUTATION_KEY,
  });
}
