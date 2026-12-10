import { onlineManager } from "@tanstack/react-query";

import { useUserId } from "@/features/auth/hooks/sessionContext";
import { i18n } from "@/lib/i18n";

import { decideRetry } from "../logic/retryDecision";
import { failedSendOutcome, type SaveOutcome } from "../logic/saveOutcome";
import { sendErrorCodeOf } from "../logic/sendError";
import { sendFailureText } from "../messages";
import type { RefuelingInput } from "../types";
import { useCreateRefueling } from "./createRefuelingMutation";
import { useQueueRefueling } from "./queueRefuelingMutation";

/**
 * Saves a new refueling with a fixed id and reports the result instead of throwing. Online it is
 * sent at once and the form shows the result. Only a row the mutation read back (the id existed,
 * lost response, ADR 0017) is compared with the input: other values mean "differs", the user
 * edits that refueling in the list. A fresh insert is not compared, the database may store a
 * value normalized without any conflict. Offline it is handed over to be sent later (ADR 0023):
 * awaiting it would keep the form waiting until the network is back.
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
      const { row, wasReadBack } = await createRefueling(variables);
      if (!wasReadBack || decideRetry({ kind: "found", row }, vehicleId, input) === "saved") {
        return { status: "saved" };
      }
      return { status: "differs", message: i18n.t("refuelingForm.savedButDiffers") };
    } catch (error) {
      return failedSendOutcome(sendErrorCodeOf(error), sendFailureText);
    }
  };
}
