// The refuelings recorded offline (ADR 0023) are not copied into the cached server list. They
// stay in the queue and are merged in here each time the list is read.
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

/** Newest first, like the server sorts: by date, then by odometer, both descending. */
export function compareNewestFirst(a: Refueling, b: Refueling): number {
  if (a.refueledOn !== b.refueledOn) return a.refueledOn < b.refueledOn ? 1 : -1;
  return b.odometerKm - a.odometerKm;
}

function toListed(entry: QueuedRefueling): ListedRefueling {
  const { id, vehicleId, input, syncState, syncError, queuedAt } = entry;
  const createdAt = new Date(queuedAt).toISOString();
  return { ...input, id, vehicleId, createdAt, receiptPath: null, syncState, syncError };
}

/**
 * The server list with the queued refuelings of this user and vehicle sorted in. One whose id is
 * already in the server list was sent meanwhile and is not shown twice; of two queued ones with
 * the same id only the first counts. Without any to add, the server list comes back as it is, so
 * everything computed from it stays memoized.
 */
export function mergePending(
  server: readonly Refueling[],
  queued: readonly QueuedRefueling[],
  { userId, vehicleId }: ListOwner,
): readonly ListedRefueling[] {
  const seen = new Set(server.map((refueling) => refueling.id));
  const waiting = queued.filter((entry) => {
    if (entry.userId !== userId || entry.vehicleId !== vehicleId || seen.has(entry.id)) {
      return false;
    }
    seen.add(entry.id);
    return true;
  });
  if (waiting.length === 0) return server;
  return [...server, ...waiting.map(toListed)].sort(compareNewestFirst);
}
