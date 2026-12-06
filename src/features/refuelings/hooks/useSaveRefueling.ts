import { useUserId } from "@/features/auth/hooks/sessionContext";
import { i18n } from "@/lib/i18n";

import { decideRetry } from "../logic/retryDecision";
import { failedSendOutcome, type SaveOutcome } from "../logic/saveOutcome";
import { sendErrorCodeOf } from "../logic/sendError";
import { saveErrorText } from "../messages";
import type { RefuelingInput } from "../types";
import { useCreateRefueling } from "./createRefuelingMutation";

/**
 * Saves a new refueling with a fixed id and reports the result instead of throwing. If the id
 * existed already, the mutation read the row back (lost response, ADR 0017); other values there
 * mean "differs", the user edits that refueling in the list.
 */
export function useSaveRefueling(vehicleId: string, id: string) {
  const userId = useUserId();
  const { mutateAsync: createRefueling } = useCreateRefueling();

  return async function save(input: RefuelingInput): Promise<SaveOutcome> {
    try {
      const row = await createRefueling({ id, userId, vehicleId, input });
      if (decideRetry({ kind: "found", row }, vehicleId, input) === "saved") {
        return { status: "saved" };
      }
      return { status: "differs", message: i18n.t("refuelingForm.savedButDiffers") };
    } catch (error) {
      return failedSendOutcome(sendErrorCodeOf(error), saveErrorText);
    }
  };
}
