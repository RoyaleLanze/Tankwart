// A failed delete as the text key the user sees: reached the server or not.
import { type SaveErrorKind, saveErrorKind } from "./saveError";

/** Why a delete failed: the request never got through, the session ended, or the server said no. */
export type DeleteErrorKind = Exclude<SaveErrorKind, "gone">;

/** Text key per kind; the hook translates it (the logic stays free of texts). */
export const DELETE_ERROR_KEYS = {
  network: "refuelingForm.deleteFailedNetwork",
  rejected: "refuelingForm.deleteFailedRejected",
  session: "refuelingForm.deleteFailedSession",
} as const satisfies Record<DeleteErrorKind, string>;

/**
 * Same classification as for saving. "Gone" cannot happen: deleting a row that is gone counts as
 * deleted, so a stray PGRST116 is just another server answer.
 */
export function deleteErrorKind(error: unknown): DeleteErrorKind {
  const kind = saveErrorKind(error);
  return kind === "gone" ? "rejected" : kind;
}

export function deleteErrorKey(error: unknown) {
  return DELETE_ERROR_KEYS[deleteErrorKind(error)];
}
