// What the user can do with refuelings in the queue that are not sent yet (ADR 0023).
import type { QueuedRefueling } from "./mergePending";

/**
 * How many refuelings of this user are still in the queue, waiting or failed, of every vehicle.
 * Signing out drops them, so the confirmation names the count.
 */
export function unsentCount(queued: readonly QueuedRefueling[], userId: string): number {
  return new Set(queued.filter((entry) => entry.userId === userId).map((entry) => entry.id)).size;
}
