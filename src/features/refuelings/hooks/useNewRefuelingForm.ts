import { useEffect, useRef, useState } from "react";

import { decimalSeparator } from "@/lib/format";
import { newId } from "@/lib/id";
import { todayIsoDate } from "@/lib/today";
import type { Vehicle } from "@/features/vehicles/types";

import { defaultFormValues } from "../logic/formSchema";
import {
  priceOriginOf,
  startValues,
  syncStationLink,
  unchangedPriceOrigin,
  type RefuelHereStation,
  type StationLink,
} from "../logic/prefill";
import type { Refueling } from "../types";
import { useNewRefuelingSave } from "./useNewRefuelingSave";
import { useRefuelingDraft } from "./useRefuelingDraft";
import { useNearestStationField } from "./useNearestStationField";
import { useRecentStations } from "./useRecentStations";
import { useClearSaveErrorOnChange } from "./useClearSaveErrorOnChange";
import { useRefuelingForm } from "./useRefuelingForm";

/**
 * The form for a new refueling: today's date and empty amounts, or the saved draft. With a
 * `station` ("Refuel here") it is a fresh form with that station and its price of the vehicle's
 * fuel; the draft stays untouched until the user types. Saved under a fresh id. The draft is
 * written while the user types and deleted once the row is stored or queued.
 */
export function useNewRefuelingForm(
  userId: string,
  vehicle: Vehicle,
  refuelings: readonly Refueling[],
  station?: RefuelHereStation,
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
  const [prefilledOrigin] = useState(() => priceOriginOf(start.values, station));
  // Only this flag lives in state: it re-renders the form when it flips, not on every keystroke.
  const [originIntact, setOriginIntact] = useState(prefilledOrigin !== null);
  // The draft goes once the row is stored or handed over to the queue: from then on the
  // waiting mutation holds it. The form may stay open (e.g. the photo upload failed); `finish`
  // keeps further edits from bringing the draft of a saved refueling back.
  const { save, receipt, receiptEdits } = useNewRefuelingSave(vehicle.id, id, draft.finish);

  const form = useRefuelingForm(vehicle, refuelings, {
    id,
    defaultValues: start.values,
    save,
  });

  // A subscription instead of useWatch: typing must not re-render the whole form for the draft
  // or the price origin.
  // With a chosen station (prefilled, restored from the draft or suggested), a changed name
  // makes the station free text: id and address go. setValue calls the subscription again, and
  // that run saves the draft. A ref, because "Nächste Tankstelle" changes the link later.
  const { watch, getValues, setValue, reset, clearErrors } = form;
  // "Remove the photo" is outdated once the user changes the photo or the network is back.
  useClearSaveErrorOnChange(clearErrors, `${receiptEdits}-${receipt.isOffline}`);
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
    const subscription = watch(() => {
      const values = getValues();
      setOriginIntact(unchangedPriceOrigin(prefilledOrigin, values.pricePerLiter) !== null);
      const synced = linkedRef.current ? syncStationLink(values, linkedRef.current) : values;
      if (synced === values) return saveDraft(values);
      setValue("stationId", synced.stationId);
      setValue("stationAddress", synced.stationAddress);
    });
    return () => subscription.unsubscribe();
  }, [watch, getValues, setValue, saveDraft, prefilledOrigin]);

  function discardDraft() {
    reset(defaultFormValues(todayIsoDate()));
    linkedRef.current = undefined;
    cancelSuggestion();
    draft.clear();
    setShowRestored(false);
  }

  return {
    ...form,
    receipt,
    stationSuggestion,
    recentStations,
    /** Where the price comes from while it is still the prefilled one; null once it is changed. */
    priceOrigin: originIntact ? prefilledOrigin : null,
    showRestored,
    dismissRestored: () => setShowRestored(false),
    discardDraft,
  };
}
