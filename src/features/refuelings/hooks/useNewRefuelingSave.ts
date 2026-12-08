import { onlineManager } from "@tanstack/react-query";

import { i18n } from "@/lib/i18n";
import { useIsOnline } from "@/lib/useIsOnline";

import { isRowStored, type SaveOutcome } from "../logic/saveOutcome";
import type { RefuelingInput } from "../types";
import { withReceipt } from "./receiptSave";
import { useReceiptPhoto } from "./useReceiptPhoto";
import { useSaveRefueling } from "./useSaveRefueling";

/**
 * Saving a refueling that is not on the server yet, under a fixed `id`, with its receipt photo:
 * for a new one and for correcting a failed one. `onTaken` runs once the row exists in the
 * database ("differs" counts too) or once it is handed over to be sent later.
 */
export function useNewRefuelingSave(vehicleId: string, id: string, onTaken: () => void) {
  const saveRefueling = useSaveRefueling(vehicleId, id);
  const receipt = useReceiptPhoto(vehicleId, id, null);
  const isOnline = useIsOnline();

  // Offline the refueling waits in the queue, which keeps no photo (ADR 0023). A photo taken
  // before the network went is not dropped silently: saving waits until the user removes it.
  async function save(input: RefuelingInput): Promise<SaveOutcome> {
    if (receipt.field.hasPhoto && !onlineManager.isOnline()) {
      return { status: "failed", message: i18n.t("receipt.offlineSaveBlocked") };
    }
    const outcome = await saveRefueling(input);
    if (isRowStored(outcome) || outcome.status === "queued") onTaken();
    return outcome;
  }

  return {
    save: withReceipt(save, receipt.applyPhoto),
    receipt: { ...receipt.field, isOffline: !isOnline },
  };
}
