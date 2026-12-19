import {
  type Mutation,
  type QueryClient,
  useMutation,
  useMutationState,
} from "@tanstack/react-query";

import { useUserId } from "@/features/auth/hooks/sessionContext";

import { unsentCount, unsentCountOfAll } from "../logic/failedActions";
import { arrivedIds, type QueuedRefueling } from "../logic/mergePending";
import { decideRetry } from "../logic/retryDecision";
import { SendError, sendErrorCodeOf, shouldRetrySend } from "../logic/sendError";
import type { Refueling } from "../types";
import {
  type CreateRefuelingVariables,
  sendRefueling,
  type SentRefueling,
} from "./createRefuelingMutation";
import { refuelingsKey, refuelingsQuery } from "./refuelingsKey";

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

export function queuedWithId(queryClient: QueryClient, id: string): Mutation[] {
  return queryClient.getMutationCache().findAll({
    predicate: (mutation) => isQueued(mutation) && idOf(mutation.state.variables) === id,
  });
}

function removeQueued(queryClient: QueryClient, id: string): void {
  const cache = queryClient.getMutationCache();
  queuedWithId(queryClient, id).forEach((mutation) => cache.remove(mutation));
}

/** The vehicle id in a mutation's variables, like idOf. */
function vehicleIdOf(variables: unknown): string | undefined {
  if (typeof variables !== "object" || variables === null || !("vehicleId" in variables)) return;
  return typeof variables.vehicleId === "string" ? variables.vehicleId : undefined;
}

/**
 * Drops every queued refueling of a vehicle, waiting or failed. For a deleted vehicle the
 * refuelings could never be sent, and a failed one would still count as unsent without any
 * history to show it.
 */
export function removeQueuedOfVehicle(queryClient: QueryClient, vehicleId: string): void {
  const cache = queryClient.getMutationCache();
  cache
    .findAll({
      predicate: (mutation) =>
        isQueued(mutation) && vehicleIdOf(mutation.state.variables) === vehicleId,
    })
    .forEach((mutation) => cache.remove(mutation));
}

/** Removes every queued refueling whose id the loaded list has (arrivedIds). */
function forgetArrived(queryClient: QueryClient, list: readonly Refueling[] | undefined): void {
  if (!list) return;
  const queuedIds = queryClient
    .getMutationCache()
    .findAll({ predicate: isQueued })
    .flatMap((mutation) => idOf(mutation.state.variables) ?? []);
  arrivedIds(queuedIds, list).forEach((id) => removeQueued(queryClient, id));
}

/**
 * Each time a refuelings list loads, from any screen or from reloadList, the queued ones it has
 * leave the queue. Here any load counts, also one that began before the insert and lacks the
 * row, so only a list with the id removes one (a sent row never goes missing). A list that
 * surely began after the insert removes it in onSuccess. As it is gone from the queue before the
 * user can open it, deleting it never brings it back.
 */
function forgetArrivedOnLoad(queryClient: QueryClient): void {
  queryClient.getQueryCache().subscribe((event) => {
    if (event.type !== "updated" || event.action.type !== "success") return;
    const [root, vehicleId] = event.query.queryKey;
    if (root !== refuelingsKey(undefined)[0] || typeof vehicleId !== "string") return;
    // Only listRefuelings writes under refuelingsKey.
    forgetArrived(queryClient, event.query.state.data as Refueling[] | undefined);
  });
}

/**
 * Loads the vehicle's list with its own queryFn, also when no screen shows it and after a
 * restart, when the restored list has none yet. Only a list in the cache is reloaded, so none
 * is created, e.g. empty after signing out. A load that started before the send may lack the
 * new row; it is awaited, not cancelled (others wait for it), and then one more load follows.
 * True if no cached list can lack the row any more: none is cached (any later load starts after
 * the insert), or the reload worked. If it fails, the next load with the row does the job.
 */
async function reloadList(queryClient: QueryClient, vehicleId: string): Promise<boolean> {
  const query = refuelingsQuery(vehicleId);
  const cached = queryClient.getQueryCache().find({ queryKey: query.queryKey, exact: true });
  if (!cached) return true;
  if (cached.state.fetchStatus === "fetching") await cached.promise?.catch(() => undefined);
  return queryClient.fetchQuery(query).then(
    () => true,
    () => false,
  );
}

/** A queued refueling that is not sent yet: waiting or failed. A sent one only waits for a list. */
function isUnsent(mutation: Mutation): boolean {
  return isQueued(mutation) && mutation.state.status !== "success";
}

/**
 * Which mutations the persister stores: waiting and failed refuelings (a failed one stays until
 * the user fixes or discards it). Nothing else, and nothing that was sent.
 */
export function shouldPersistMutation(mutation: Mutation): boolean {
  return isUnsent(mutation);
}

/**
 * Sends a waiting refueling. Unlike in the form, nobody looks at a read-back row: if the id was
 * stored before with other values, sending fails with "differs" and the entry leaves the queue
 * (onError), because the list shows the stored row under that id. A retry that was already
 * waiting when the queue was cleared (signing out) finds itself gone and is never sent, also
 * not when the same user signs in again.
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
  forgetArrivedOnLoad(queryClient);
  queryClient.setMutationDefaults(QUEUE_REFUELING_MUTATION_KEY, {
    mutationFn: (variables: CreateRefuelingVariables) => sendQueued(queryClient, variables),
    // A sent one stays in the queue, shown as waiting, until no cached list can lack it: the
    // cached list has it already (stored by an earlier try whose answer got lost, read back),
    // the list was reloaded after the insert, or none is cached. A reloaded list without it
    // means the row was deleted meanwhile (another device); it leaves too, so the sent mutation
    // does not stay in memory (gcTime) until the app ends. If reloading fails it stays as
    // waiting until a loaded list has its id (forgetArrivedOnLoad).
    onSuccess: async (_sent, { id, vehicleId }) => {
      forgetArrived(queryClient, queryClient.getQueryData(refuelingsKey(vehicleId)));
      if (await reloadList(queryClient, vehicleId)) removeQueued(queryClient, id);
    },
    // Never sent for another user: it goes at once instead of being stored as failed. One that
    // differs goes too: the list shows the stored row under that id, so it could never show.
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

/**
 * A queued refueling as the lists need it: failed, or waiting. A sent one counts as waiting
 * until the list is loaded again; then it leaves the queue (onSuccess, forgetArrivedOnLoad).
 */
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
 * sent one is still here only until the list is loaded again.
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

/**
 * How many of the signed-in user's refuelings are not sent yet, waiting or failed. A sent one
 * still in the queue (until a list has it) is not lost by signing out, so it does not count.
 */
export function useUnsentRefuelingCount(): number {
  const userId = useUserId();
  return unsentCount(useUnsentRefuelings(), userId);
}

/**
 * Like `useUnsentRefuelingCount`, but without a user: for the screen shown while the session
 * could not be renewed, where the user id is not known and no provider exists.
 */
export function useAllUnsentRefuelingCount(): number {
  return unsentCountOfAll(useUnsentRefuelings());
}

function useUnsentRefuelings(): QueuedRefueling[] {
  return useMutationState({ filters: { predicate: isUnsent }, select: toQueuedRefueling });
}
