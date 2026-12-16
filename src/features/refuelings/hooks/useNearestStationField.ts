import { useCallback, useRef, useState, type RefObject } from "react";
import { Linking } from "react-native";

import { decimalSeparator } from "@/lib/format";
import type { FuelType } from "@/features/vehicles/types";
import { useStationSuggestion } from "@/features/stations/hooks/useStationSuggestion";
import {
  needsAppSettings,
  type StationSuggestion,
} from "@/features/stations/logic/stationSuggestion";
import { suggestionHint } from "@/features/stations/messages";

import { suggestStation, type StationLink, type SuggestedStation } from "../logic/prefill";
import type { StationSuggestionModel } from "../types";
import type { useRefuelingForm } from "./useRefuelingForm";

type Form = Pick<ReturnType<typeof useRefuelingForm>, "getValues" | "setValue" | "clearErrors">;

/**
 * "Nächste Tankstelle" at the station field (M5): on a tap the nearest station within 2 km goes
 * into the form with its price of the vehicle's fuel, replacing what was there (an explicit
 * action of the user); other fields stay, and a price stays if the station has none for the
 * fuel or if the fetched price is outdated. Only the station is stored, never the position.
 * Without a station the hint says why and the field stays free text; a "station missing" error
 * is cleared when the search starts, because the field shows the error instead of the hint, which
 * would hide that reason (the next submit validates the empty field again). `linkedRef` holds the
 * station the name is compared to (see syncStationLink); it points to the new station afterwards.
 *
 * `cancel` drops a running search and the hint: call it when the name changes or the form is
 * discarded, so a late result does not overwrite what the user did meanwhile.
 */
export function useNearestStationField(
  { getValues, setValue, clearErrors }: Form,
  fuelType: FuelType,
  linkedRef: RefObject<StationLink | undefined>,
) {
  const { suggest, isSuggesting } = useStationSuggestion();
  const [outcome, setOutcome] = useState<StationSuggestion>();
  // Counts the cancels; a search only applies its result if none happened since it started.
  const generation = useRef(0);

  const cancel = useCallback(() => {
    generation.current += 1;
    setOutcome(undefined);
  }, []);

  function fillIn(suggested: SuggestedStation) {
    const values = suggestStation(getValues(), suggested, fuelType, decimalSeparator());
    const { stationId, stationName, stationAddress, pricePerLiter } = values;
    linkedRef.current = { stationId, stationName, stationAddress };
    // The name first: while it differs from the link, the form would see a renamed station and
    // clear id and address again.
    setValue("stationName", stationName);
    setValue("stationId", stationId);
    setValue("stationAddress", stationAddress);
    setValue("pricePerLiter", pricePerLiter);
    clearErrors(["stationName", "pricePerLiter"]);
  }

  async function onSuggest() {
    clearErrors("stationName");
    setOutcome(undefined);
    const startedAt = generation.current;
    const suggestion = await suggest();
    if (!suggestion || startedAt !== generation.current) return;
    if (suggestion.kind === "found") fillIn(suggestion);
    // After fillIn: setting the name there cancels, which clears the outcome.
    setOutcome(suggestion);
  }

  const field: StationSuggestionModel = {
    onSuggest: () => void onSuggest(),
    isLoading: isSuggesting,
    hint: outcome && suggestionHint(outcome, fuelType),
    onOpenSettings:
      outcome && needsAppSettings(outcome) ? () => void Linking.openSettings() : undefined,
  };
  return { field, cancel };
}
