import { onlineManager } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import { decimalSeparator } from "@/lib/format";
import { i18n } from "@/lib/i18n";
import { newId } from "@/lib/id";
import { todayIsoDate } from "@/lib/today";
import { useIsOnline } from "@/lib/useIsOnline";
import type { Vehicle } from "@/features/vehicles/types";

import { defaultFormValues } from "../logic/formSchema";
import {
  startValues,
  syncStationLink,
  type PrefillStation,
  type StationLink,
} from "../logic/prefill";
import { isRowStored, type SaveOutcome } from "../logic/saveOutcome";
import type { Refueling, RefuelingInput } from "../types";
import { withReceipt } from "./receiptSave";
import { useReceiptPhoto } from "./useReceiptPhoto";
import { useRefuelingDraft } from "./useRefuelingDraft";
import { useNearestStationField } from "./useNearestStationField";
import { useRecentStations } from "./useRecentStations";
import { useClearSaveErrorOnChange } from "./useClearSaveErrorOnChange";
import { useRefuelingForm } from "./useRefuelingForm";
import { useSaveRefueling } from "./useSaveRefueling";

/**
 * The form for a new refueling: today's date and empty amounts, or the saved draft. With a
 * `station` ("Refuel here") it is a fresh form with that station and its price of the vehicle's
 * fuel; the draft stays untouched until the user types. Saved under a fresh id. The draft is
 * written while the user types and deleted once the row is stored.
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
  const [start] = useState(() =>
    startValues({
      today: todayIsoDate(),
      draft: draft.restored,
      station,
      fuelType: vehicle.fuelType,
      separator: decimalSeparator(),
    }),
  );
  const [showRestored, setShowRestored] = useState(start.isRestored);
  const saveRefueling = useSaveRefueling(vehicle.id, id);
  const receipt = useReceiptPhoto(vehicle.id, id, null);
  const isOnline = useIsOnline();

  // The draft goes once the row exists in the database ("differs" counts too: the row is there),
  // or once it is handed over to be sent later: from then on the waiting mutation holds it.
  // Offline the refueling waits in the queue, which keeps no photo (ADR 0023). A photo taken
  // before the network went is not dropped silently: saving waits until the user removes it.
  async function save(input: RefuelingInput): Promise<SaveOutcome> {
    if (receipt.field.hasPhoto && !onlineManager.isOnline()) {
      return { status: "failed", message: i18n.t("receipt.offlineSaveBlocked") };
    }
    const outcome = await saveRefueling(input);
    // The form may stay open (e.g. the photo upload failed); `finish` keeps further edits from
    // bringing the draft of a saved refueling back.
    if (isRowStored(outcome) || outcome.status === "queued") draft.finish();
    return outcome;
  }

  const form = useRefuelingForm(vehicle, refuelings, {
    id,
    defaultValues: start.values,
    save: withReceipt(save, receipt.applyPhoto),
  });

  // A subscription instead of useWatch: typing must not re-render the whole form for the draft.
  // With a chosen station (prefilled, restored from the draft or suggested), a changed name
  // makes the station free text: id and address go. setValue calls the subscription again, and
  // that run saves the draft. A ref, because "Nächste Tankstelle" changes the link later.
  const { watch, getValues, setValue, reset, clearErrors } = form;
  // "Remove the photo" is outdated once the photo is gone or the network is back.
  useClearSaveErrorOnChange(clearErrors, `${receipt.field.hasPhoto}-${isOnline}`);
  const { save: saveDraft } = draft;
  const linkedRef = useRef<StationLink | undefined>(
    start.values.stationId ? start.values : undefined,
  );
  const { field: stationSuggestion, cancel: cancelSuggestion } = useNearestStationField(
    form,
    vehicle.fuelType,
    linkedRef,
  );
  const recentStations = useRecentStations(form, refuelings, linkedRef);
  useEffect(() => {
    const subscription = watch((_values, { name }) => {
      // A search that runs while the user types the station must not overwrite it.
      if (name === "stationName") cancelSuggestion();
      const values = getValues();
      const synced = linkedRef.current ? syncStationLink(values, linkedRef.current) : values;
      if (synced === values) return saveDraft(values);
      setValue("stationId", synced.stationId);
      setValue("stationAddress", synced.stationAddress);
    });
    return () => subscription.unsubscribe();
  }, [watch, getValues, setValue, saveDraft, cancelSuggestion]);

  function discardDraft() {
    reset(defaultFormValues(todayIsoDate()));
    linkedRef.current = undefined;
    cancelSuggestion();
    draft.clear();
    setShowRestored(false);
  }

  return {
    ...form,
    receipt: { ...receipt.field, isOffline: !isOnline },
    stationSuggestion,
    recentStations,
    showRestored,
    dismissRestored: () => setShowRestored(false),
    discardDraft,
  };
}
