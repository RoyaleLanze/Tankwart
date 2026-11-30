import { useState, type RefObject } from "react";

import type { FuelType } from "@/features/vehicles/types";
import { useStationSuggestion } from "@/features/stations/hooks/useStationSuggestion";
import { suggestionHintText } from "@/features/stations/messages";
import type { Station } from "@/features/stations/types";

import { prefillFromStation, type StationLink } from "../logic/prefill";
import type { StationSuggestionModel } from "../types";
import type { useRefuelingForm } from "./useRefuelingForm";

type Form = Pick<ReturnType<typeof useRefuelingForm>, "getValues" | "setValue" | "clearErrors">;

/**
 * "Nächste Tankstelle" at the station field (M5): on a tap the nearest station within 2 km goes
 * into the form with its price of the vehicle's fuel, replacing what was there (an explicit
 * action of the user); other fields stay. Only the station is stored, never the position.
 * Without a station the hint says why and the field stays free text. `linkedRef` holds the station
 * the name is compared to (see syncStationLink); it points to the new station afterwards.
 */
export function useNearestStationField(
  { getValues, setValue, clearErrors }: Form,
  fuelType: FuelType,
  linkedRef: RefObject<StationLink | undefined>,
): StationSuggestionModel {
  const { suggest, isSuggesting } = useStationSuggestion();
  const [hint, setHint] = useState<string>();

  function fillIn(station: Station) {
    const { stationId, stationName, stationAddress, pricePerLiter } = prefillFromStation(
      getValues(),
      station,
      fuelType,
    );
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
    setHint(undefined);
    const suggestion = await suggest();
    if (!suggestion) return;
    if (suggestion.kind === "found") fillIn(suggestion.station);
    else setHint(suggestionHintText(suggestion));
  }

  return { onSuggest: () => void onSuggest(), isLoading: isSuggesting, hint };
}
