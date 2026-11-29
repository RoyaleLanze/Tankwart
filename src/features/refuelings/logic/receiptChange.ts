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
 * The change after "Entfernen". Without a stored photo there is nothing to delete on save, so
 * a photo that was only taken is simply dropped.
 */
export function changeAfterRemove(storedPath: string | null): ReceiptChange {
  return storedPath === null ? KEEP_RECEIPT : { kind: "remove" };
}
