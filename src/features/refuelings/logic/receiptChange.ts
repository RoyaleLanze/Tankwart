/**
 * What the user did to the receipt photo in the form, applied only on save (M3): the photo stays
 * on the device until then. `keep` means the stored photo, if any, stays as it is.
 */
export type ReceiptChange =
  { kind: "keep" } | { kind: "replace"; uri: string } | { kind: "remove" };

/** The photo the form shows: the one just taken, the stored one, or none. */
export type ReceiptView =
  { kind: "none" } | { kind: "local"; uri: string } | { kind: "stored"; path: string };

export const KEEP_RECEIPT: ReceiptChange = { kind: "keep" };

export function receiptView(change: ReceiptChange, storedPath: string | null): ReceiptView {
  if (change.kind === "replace") return { kind: "local", uri: change.uri };
  if (change.kind === "remove" || storedPath === null) return { kind: "none" };
  return { kind: "stored", path: storedPath };
}

/**
 * Whether an upload of this photo was started for the row. Then the object may exist in the
 * bucket although the row has no path (the upload worked, storing the path failed, or a timeout).
 */
export type UploadAttempt = "never" | "started";

/**
 * The change after "Entfernen". A photo that was only taken, with no stored path and no upload
 * attempt, is simply dropped: there is nothing to delete. After an attempt the object may be in
 * the bucket, so it is removed on save (removing a missing object is no error).
 */
export function changeAfterRemove(
  storedPath: string | null,
  attempt: UploadAttempt,
): ReceiptChange {
  return storedPath === null && attempt === "never" ? KEEP_RECEIPT : { kind: "remove" };
}

/**
 * Whether the form says "Wird beim Speichern übernommen": a removal always changes something on
 * save (a stored photo or an object of a failed upload), a replacement only when a photo is
 * stored, a new photo for a new refueling is not a change of anything.
 */
export function hasPendingReceiptChange(change: ReceiptChange, storedPath: string | null): boolean {
  if (change.kind === "remove") return true;
  return change.kind === "replace" && storedPath !== null;
}

/** Whether a save already failed while it changed the photo (upload, replace or delete). */
export type PhotoSaveState = "untouched" | "failed";

/**
 * Whether "Rückgängig" may bring the stored photo back: only after "Entfernen" of a stored photo,
 * and not once a save of the change failed. Then the object may be deleted or overwritten
 * already; the other values are stored by then, so leaving the form loses nothing.
 */
export function canUndoRemove(
  change: ReceiptChange,
  storedPath: string | null,
  saveState: PhotoSaveState,
): boolean {
  return change.kind === "remove" && storedPath !== null && saveState === "untouched";
}
