import { removeReceipt, uploadReceipt } from "../api/receiptsApi";
import type { ReceiptChange } from "../logic/receiptChange";
import { ReceiptError, receiptErrorCode } from "../logic/receiptError";
import type { SaveOutcome } from "../logic/saveOutcome";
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

/**
 * Saves the refueling first and only then handles the photo. If the refueling is not saved,
 * nothing happens to the photo, so a failed save loses nothing.
 */
export function withReceipt(
  save: (input: RefuelingInput) => Promise<SaveOutcome>,
  applyPhoto: () => Promise<SaveOutcome>,
) {
  return async function saveWithReceipt(input: RefuelingInput): Promise<SaveOutcome> {
    const outcome = await save(input);
    return outcome.status === "saved" ? applyPhoto() : outcome;
  };
}
