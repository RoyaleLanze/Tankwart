import { useEffect, useState } from "react";

import { newId } from "@/lib/id";
import { todayIsoDate } from "@/lib/today";
import type { Vehicle } from "@/features/vehicles/types";

import { defaultFormValues } from "../logic/formSchema";
import type { RefuelingFormValues } from "../logic/formValues";
import { prefillFromStation, type PrefillStation } from "../logic/prefill";
import { isRowStored, type SaveOutcome } from "../logic/saveOutcome";
import type { Refueling, RefuelingInput } from "../types";
import { withReceipt } from "./receiptSave";
import { useReceiptPhoto } from "./useReceiptPhoto";
import { useRefuelingDraft } from "./useRefuelingDraft";
import { useRefuelingForm } from "./useRefuelingForm";
import { useSaveRefueling } from "./useSaveRefueling";

/**
 * The form for a new refueling: today's date and empty amounts, or the saved draft. With a
 * `station` ("Refuel here") its name, address and price of the vehicle's fuel replace those of
 * the draft. Saved under a fresh id. The draft is written while the user types and deleted
 * once the row is stored.
 */
export function useNewRefuelingForm(
  userId: string,
  vehicle: Vehicle,
  refuelings: readonly Refueling[],
  station?: PrefillStation,
) {
  // One id per form: a retry after a failed attempt sends the same one (ADR 0017).
  const [id] = useState(newId);
  const draft = useRefuelingDraft(userId, vehicle.id);
  const [showRestored, setShowRestored] = useState(draft.restored !== null);
  // A discarded draft keeps the station that was chosen.
  const withStation = (values: RefuelingFormValues) =>
    station ? prefillFromStation(values, station, vehicle.fuelType) : values;
  const saveRefueling = useSaveRefueling(vehicle.id, id);
  const receipt = useReceiptPhoto(vehicle.id, id, null);

  // The draft goes once the row exists in the database. "differs" counts too: the row is there.
  // With offline saving (#107) this moves to where the mutation is handed over, not finished.
  async function save(input: RefuelingInput): Promise<SaveOutcome> {
    const outcome = await saveRefueling(input);
    // The form may stay open (e.g. the photo upload failed); `finish` keeps further edits from
    // bringing the draft of a saved refueling back.
    if (isRowStored(outcome)) draft.finish();
    return outcome;
  }

  const form = useRefuelingForm(vehicle, refuelings, {
    id,
    defaultValues: withStation(draft.restored ?? defaultFormValues(todayIsoDate())),
    save: withReceipt(save, receipt.applyPhoto),
  });

  // A subscription instead of useWatch: typing must not re-render the whole form for the draft.
  const { watch, getValues, reset } = form;
  const { save: saveDraft } = draft;
  useEffect(() => {
    const subscription = watch(() => saveDraft(getValues()));
    return () => subscription.unsubscribe();
  }, [watch, getValues, saveDraft]);

  function discardDraft() {
    reset(withStation(defaultFormValues(todayIsoDate())));
    draft.clear();
    setShowRestored(false);
  }

  return {
    ...form,
    receipt: receipt.field,
    showRestored,
    dismissRestored: () => setShowRestored(false),
    discardDraft,
  };
}
