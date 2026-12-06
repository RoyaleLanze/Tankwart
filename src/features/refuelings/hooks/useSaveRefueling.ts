import { onlineManager } from "@tanstack/react-query";

import { useUserId } from "@/features/auth/hooks/sessionContext";
import { i18n } from "@/lib/i18n";

import { decideRetry } from "../logic/retryDecision";
import { failedSendOutcome, type SaveOutcome } from "../logic/saveOutcome";
import { sendErrorCodeOf } from "../logic/sendError";
import { saveErrorText } from "../messages";
import type { RefuelingInput } from "../types";
import { useCreateRefueling, useQueueRefueling } from "./createRefuelingMutation";

/**
 * Saves a new refueling with a fixed id and reports the result instead of throwing. Online it
 * is sent at once and the form shows the result. If the id existed already, the mutation read
 * the row back (lost response, ADR 0017); other values there mean "differs". Offline it is
 * handed over to be sent later (ADR 0023): awaiting it would keep the form waiting until the
 * network is back.
 */
export function useSaveRefueling(vehicleId: string, id: string) {
  const userId = useUserId();
  const { mutateAsync: createRefueling } = useCreateRefueling();
  const { mutate: queueRefueling } = useQueueRefueling();

  return async function save(input: RefuelingInput): Promise<SaveOutcome> {
    const variables = { id, userId, vehicleId, input };
    if (!onlineManager.isOnline()) {
      queueRefueling(variables);
      return { status: "queued" };
    }
    try {
      const row = await createRefueling(variables);
      if (decideRetry({ kind: "found", row }, vehicleId, input) === "saved") {
        return { status: "saved" };
      }
      return { status: "differs", message: i18n.t("refuelingForm.savedButDiffers") };
    } catch (error) {
      return failedSendOutcome(sendErrorCodeOf(error), saveErrorText);
    }
  };
}
