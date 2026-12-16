import { decimalSeparator } from "@/lib/format";
import type { Vehicle } from "@/features/vehicles/types";

import { formValuesOf } from "../logic/formValues";
import type { Refueling } from "../types";
import type { CreateRefuelingVariables } from "./createRefuelingMutation";
import { useFailedRefuelingActions } from "./failedRefuelings";
import { useClearSaveErrorOnChange } from "./useClearSaveErrorOnChange";
import { useNewRefuelingSave } from "./useNewRefuelingSave";
import { useRefuelingForm } from "./useRefuelingForm";

/**
 * The form for correcting a refueling whose send failed (ADR 0023, point 7): it starts with the
 * failed values and saves like a new one under the same id, as the row does not exist. Only once
 * it is stored or queued again does the failed one go, so cancelling loses nothing and there is
 * never a second copy. No draft: the failed entry is the starting point.
 */
export function useCorrectRefuelingForm(
  vehicle: Vehicle,
  refuelings: readonly Refueling[],
  failed: CreateRefuelingVariables,
) {
  const { discard } = useFailedRefuelingActions();
  const { save, receipt, receiptEdits } = useNewRefuelingSave(vehicle.id, failed.id, () =>
    discard(failed.id),
  );
  const form = useRefuelingForm(vehicle, refuelings, {
    id: failed.id,
    defaultValues: formValuesOf(failed.input, decimalSeparator()),
    save,
  });
  // "Remove the photo" is outdated once the user changes the photo or the network is back.
  useClearSaveErrorOnChange(form.clearErrors, `${receiptEdits}-${receipt.isOffline}`);
  return { ...form, receipt };
}
