// The refuelings recorded offline (ADR 0023) are not copied into the cached server list. They
// stay in the queue and are merged in here each time the list is read. Waiting ones count like
// stored ones (sums, consumption, odometer checks); failed ones count nowhere and only appear as
// rows in the history and detail (failedRefuelings, then withFailedEntries).
import { compareStrings } from "@/lib/compare";

import type { ListedRefueling, Refueling, RefuelingInput, SyncState } from "../types";
import type { SendErrorCode } from "./sendError";

/** A refueling in the queue, as read from its waiting or failed mutation. */
export type QueuedRefueling = {
  id: string;
  /** Who recorded it; only that user may see it. */
  userId: string;
  vehicleId: string;
  input: RefuelingInput;
  syncState: SyncState;
  syncError: SendErrorCode | null;
  /** When it was handed over (ms since 1970); stands in for the server's createdAt. */
  queuedAt: number;
};

/** Whose list is shown: the signed-in user and the vehicle on screen. */
export type ListOwner = { userId: string; vehicleId: string | undefined };

type NewestFirstInput = Pick<Refueling, "id" | "refueledOn" | "odometerKm">;

/**
 * Newest first, like the server sorts: by date, then by odometer, both descending. On a full tie
 * (only possible in the queue, the database refuses it) the id decides, descending like the
 * history (sortChronologically reversed), so the order does not depend on the queue order.
 */
export function compareNewestFirst(a: NewestFirstInput, b: NewestFirstInput): number {
  return (
    compareStrings(b.refueledOn, a.refueledOn) ||
    b.odometerKm - a.odometerKm ||
    compareStrings(b.id, a.id)
  );
}

function toListed(entry: QueuedRefueling): ListedRefueling {
  const { id, vehicleId, input, syncState, syncError, queuedAt } = entry;
  // A mutation stored by an older version may lack the time; toISOString would throw then.
  const createdAt = Number.isFinite(queuedAt) ? new Date(queuedAt).toISOString() : input.refueledOn;
  return { ...input, id, vehicleId, createdAt, receiptPath: null, syncState, syncError };
}

/** The queued ones in this state of this user and vehicle that the list does not have yet. */
function newOwn(
  list: readonly Refueling[],
  queued: readonly QueuedRefueling[],
  { userId, vehicleId }: ListOwner,
  syncState: SyncState,
): ListedRefueling[] {
  const seen = new Set(list.map((refueling) => refueling.id));
  return queued
    .filter((entry) => {
      if (entry.syncState !== syncState || entry.userId !== userId) return false;
      if (entry.vehicleId !== vehicleId || seen.has(entry.id)) return false;
      seen.add(entry.id);
      return true;
    })
    .map(toListed);
}

/**
 * The server list with the waiting refuelings of this user and vehicle sorted in. One whose id is
 * already in the server list was sent meanwhile and is not shown twice; of two queued ones with
 * the same id only the first counts. Failed ones are left out. Without any to add, the server
 * list comes back as it is, so everything computed from it stays memoized.
 */
export function mergePending(
  server: readonly Refueling[],
  queued: readonly QueuedRefueling[],
  owner: ListOwner,
): readonly ListedRefueling[] {
  const waiting = newOwn(server, queued, owner, "pending");
  if (waiting.length === 0) return server;
  return [...server, ...waiting].sort(compareNewestFirst);
}

/** The failed refuelings of this user and vehicle that are not in `list`, newest first. */
export function failedRefuelings(
  list: readonly Refueling[],
  queued: readonly QueuedRefueling[],
  owner: ListOwner,
): ListedRefueling[] {
  return newOwn(list, queued, owner, "failed").sort(compareNewestFirst);
}

/**
 * The queued ids that a loaded server list has. The list is the truth: such a refueling was
 * sent, so it leaves the queue and from then on only shows from the list. Deleting it later then
 * cannot bring the queued copy back as waiting.
 */
export function arrivedIds(
  queuedIds: readonly string[],
  list: readonly Pick<Refueling, "id">[],
): string[] {
  const listed = new Set(list.map((refueling) => refueling.id));
  return queuedIds.filter((id) => listed.has(id));
}
