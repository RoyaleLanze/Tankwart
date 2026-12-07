import { useUserId } from "@/features/auth/hooks/sessionContext";
import { i18n } from "@/lib/i18n";

import { decideRetry } from "../logic/retryDecision";
import { failedSendOutcome, type SaveOutcome } from "../logic/saveOutcome";
import { sendErrorCodeOf } from "../logic/sendError";
import { saveErrorText } from "../messages";
import type { RefuelingInput } from "../types";
import { useCreateRefueling } from "./createRefuelingMutation";

/**
 * Saves a new refueling with a fixed id and reports the result instead of throwing. Only a row the
 * mutation read back (the id existed, lost response, ADR 0017) is compared with the input: other
 * values mean "differs", the user edits that refueling in the list. A fresh insert is not
 * compared, the database may store a value normalized without any conflict.
 */
export function useSaveRefueling(vehicleId: string, id: string) {
  const userId = useUserId();
  const { mutateAsync: createRefueling } = useCreateRefueling();

  return async function save(input: RefuelingInput): Promise<SaveOutcome> {
    try {
      const { row, wasReadBack } = await createRefueling({ id, userId, vehicleId, input });
      if (!wasReadBack || decideRetry({ kind: "found", row }, vehicleId, input) === "saved") {
        return { status: "saved" };
      }
      return { status: "differs", message: i18n.t("refuelingForm.savedButDiffers") };
    } catch (error) {
      return failedSendOutcome(sendErrorCodeOf(error), saveErrorText);
    }
  };
}
