// A failed delete as the text key the user sees: reached the server or not.
import { saveErrorKind } from "./saveError";

/** Why a delete failed: the server turned the request down, or it never got through. */
export type DeleteErrorKind = "network" | "rejected";

/** Text key per kind; the hook translates it (the logic stays free of texts). */
export const DELETE_ERROR_KEYS = {
  network: "refuelingForm.deleteFailedNetwork",
  rejected: "refuelingForm.deleteFailedRejected",
} as const satisfies Record<DeleteErrorKind, string>;

/**
 * Same classification as for saving (SQLSTATE classes 22 and 23 mean "rejected", everything
 * else can be retried). "Gone" cannot happen: deleting a row that is gone counts as deleted.
 */
export function deleteErrorKind(error: unknown): DeleteErrorKind {
  return saveErrorKind(error) === "rejected" ? "rejected" : "network";
}

export function deleteErrorKey(error: unknown) {
  return DELETE_ERROR_KEYS[deleteErrorKind(error)];
}
