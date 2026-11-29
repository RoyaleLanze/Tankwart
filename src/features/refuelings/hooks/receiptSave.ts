import { removeReceipt, uploadReceipt } from "../api/receiptsApi";
import type { ReceiptChange } from "../logic/receiptChange";
import { ReceiptError, receiptErrorCode } from "../logic/receiptError";
import { isRowStored, type SaveOutcome } from "../logic/saveOutcome";
import { receiptErrorText } from "../messages";
import type { RefuelingInput } from "../types";

/**
 * Carries out the photo change once the refueling is stored. A failure is a result, not an
 * exception: the refueling stays saved and the form shows what went wrong (M15). Repeating the
 * save is safe, because the upload overwrites and removing a missing photo is no error.
 */
export async function applyReceiptChange(
  refuelingId: string,
  change: ReceiptChange,
): Promise<SaveOutcome> {
  try {
    if (change.kind === "replace") await uploadReceipt(refuelingId, change.uri);
    if (change.kind === "remove") await removeReceipt(refuelingId);
    return { status: "saved" };
  } catch (error) {
    const code = error instanceof ReceiptError ? error.code : receiptErrorCode(error);
    const action = change.kind === "remove" ? "remove" : "upload";
    return { status: "failed", message: receiptErrorText(action, code) };
  }
}

/** What the form needs from the photo to save it together with the refueling. */
export type ReceiptSaveSteps = {
  /** Called when a save starts, so a failure of an earlier attempt is not shown any more. */
  resetFailure: () => void;
  applyPhoto: () => Promise<SaveOutcome>;
};

/**
 * Saves the refueling first and only then handles the photo. If the row is not stored, nothing
 * happens to the photo, so a failed save loses nothing. If the row exists but differs from the
 * input ("differs"), the photo is uploaded too: its path depends only on the row's id. A photo
 * failure replaces the outcome, so the user can retry; otherwise the outcome of the save stays.
 */
export function withReceipt(
  save: (input: RefuelingInput) => Promise<SaveOutcome>,
  { resetFailure, applyPhoto }: ReceiptSaveSteps,
) {
  return async function saveWithReceipt(input: RefuelingInput): Promise<SaveOutcome> {
    resetFailure();
    const outcome = await save(input);
    if (!isRowStored(outcome)) return outcome;
    const photo = await applyPhoto();
    return photo.status === "saved" ? outcome : photo;
  };
}
