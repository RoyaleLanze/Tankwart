// What the user can do with a queued refueling whose send failed (ADR 0023, point 7). Correcting
// and discarding are always possible; sending the same values again only helps if the server
// never judged them.
import type { QueuedRefueling } from "./mergePending";
import type { SendErrorCode } from "./sendError";

/** The network was gone too long, or the sign-in could not be renewed: the values are fine. */
const RESENDABLE_CODES: readonly SendErrorCode[] = ["network", "sessionExpired", "rateLimited"];

/** Whether "Erneut senden" is offered: not after a rejection by the server (e.g. odometer). */
export function canResend(code: SendErrorCode | null): boolean {
  return code !== null && RESENDABLE_CODES.includes(code);
}

/**
 * How many refuelings of this user are still in the queue, waiting or failed, of every vehicle.
 * Signing out drops them, so the confirmation names the count.
 */
export function unsentCount(queued: readonly QueuedRefueling[], userId: string): number {
  return new Set(queued.filter((entry) => entry.userId === userId).map((entry) => entry.id)).size;
}
