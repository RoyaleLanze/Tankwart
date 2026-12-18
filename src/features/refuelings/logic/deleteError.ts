// A failed delete as the text key the user sees: reached the server or not.
import { ReceiptError, httpStatus, receiptErrorCode } from "./receiptError";
import { type SaveErrorKind, saveErrorKind } from "./saveError";

/** Why a delete failed: the request never got through, or the server answered. */
export type DeleteErrorKind = Exclude<SaveErrorKind, "gone">;

/** Text key per kind; the hook translates it (the logic stays free of texts). */
export const DELETE_ERROR_KEYS = {
  network: "refuelingForm.deleteFailedNetwork",
  rejected: "refuelingForm.deleteFailedRejected",
} as const satisfies Record<DeleteErrorKind, string>;

/**
 * Same classification as for saving. "Gone" cannot happen: deleting a row that is gone counts as
 * deleted, so a stray PGRST116 is just another server answer. A ReceiptError (e.g. the stored
 * session could not be read while removing the photo) carries its kind in `code`. That is no
 * server code, so it is read first. Next comes an HTTP status (a raw Storage error): the status
 * decides as for receipts, so a 401 or 403 is "rejected", while 408, 429 and 5xx stay "network".
 * Without a status the server code decides.
 */
export function deleteErrorKind(error: unknown): DeleteErrorKind {
  if (error instanceof ReceiptError) return error.code === "network" ? "network" : "rejected";
  if (httpStatus(error) !== null)
    return receiptErrorCode(error) === "network" ? "network" : "rejected";
  const kind = saveErrorKind(error);
  return kind === "gone" ? "rejected" : kind;
}

export function deleteErrorKey(error: unknown) {
  return DELETE_ERROR_KEYS[deleteErrorKind(error)];
}
