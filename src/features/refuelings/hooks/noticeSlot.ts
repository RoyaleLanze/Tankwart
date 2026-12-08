// One slot between two screens: the form or the delete dialog posts what happened to a refueling,
// the screen the user lands on takes it. Module state, because the two screens share no parent
// that outlives both and nothing re-renders when a notice is posted.
import type { SavedAs } from "../logic/saveOutcome";

/** What happened to a refueling on a screen the user has just left. */
export type RefuelingNotice = SavedAs | "deleted" | "discarded";

let slot: { userId: string; notice: RefuelingNotice } | null = null;

/**
 * Leaves a notice for the next screen. The caller passes the id of the user it was rendered for,
 * not the current one: a save that finishes after a sign-out must not show up for the next user.
 * A newer notice replaces one that nobody took.
 */
export function postNotice(userId: string, notice: RefuelingNotice): void {
  slot = { userId, notice };
}

/**
 * Takes the notice of this user and empties the slot. A notice of another user is dropped, so it
 * is never shown to the wrong account.
 */
export function takeNotice(userId: string): RefuelingNotice | null {
  const posted = slot;
  slot = null;
  return posted?.userId === userId ? posted.notice : null;
}
