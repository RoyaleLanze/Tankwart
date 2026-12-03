import { useCallback, useRef, useState, type RefObject } from "react";
import { Linking } from "react-native";

import type { FuelType } from "@/features/vehicles/types";
import { useStationSuggestion } from "@/features/stations/hooks/useStationSuggestion";
import {
  needsAppSettings,
  type StationSuggestion,
} from "@/features/stations/logic/stationSuggestion";
import { suggestionHint } from "@/features/stations/messages";
import type { Station } from "@/features/stations/types";

import { suggestStation, suggestStationOnly, type StationLink } from "../logic/prefill";
import type { StationSuggestionModel } from "../types";
import type { useRefuelingForm } from "./useRefuelingForm";

type Form = Pick<ReturnType<typeof useRefuelingForm>, "getValues" | "setValue" | "clearErrors">;

/**
 * "Nächste Tankstelle" at the station field (M5): on a tap the nearest station within 2 km goes
 * into the form with its price of the vehicle's fuel, replacing what was there (an explicit
 * action of the user); other fields stay, and a price stays if the station has none for the
 * fuel or if the fetched price is outdated. Only the station is stored, never the position.
 * Without a station the hint says why and the field stays free text. `linkedRef` holds the station the name is compared to (see
 * syncStationLink); it points to the new station afterwards.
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

  // An outdated price (see isPriceFresh) is not taken over: station only, the price stays.
  function fillIn(station: Station, isPriceFresh: boolean) {
    const suggest = isPriceFresh ? suggestStation : suggestStationOnly;
    const values = suggest(getValues(), station, fuelType);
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
    setOutcome(undefined);
    const startedAt = generation.current;
    const suggestion = await suggest();
    if (!suggestion || startedAt !== generation.current) return;
    if (suggestion.kind === "found") fillIn(suggestion.station, suggestion.isPriceFresh);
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
