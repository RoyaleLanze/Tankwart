import { useQueryClient } from "@tanstack/react-query";

import { placeLocation } from "../logic/placeQuery";
import type { PlaceResult } from "../logic/placeSearch";
import type { PlaceSearchModel } from "../types";
import { useChosenPlace } from "./useChosenPlace";
import { useCurrentPosition } from "./useCurrentPosition";
import { usePlaceSearch } from "./usePlaceSearch";
import { STATIONS_KEY } from "./useStations";

/**
 * Where the search starts: at a place from the place field (`place`, M9 "gesuchter Ort") or at
 * the device. A place counts as a located position, so the device is not asked (works without
 * permission, M15). The latest action decides: `switchToDevice` ("Meinen Standort verwenden")
 * drops the place again (and the field text with it; without a place the field is left alone).
 * `forgetList` runs on every new origin; `approximateBefore` keeps the hint "approximate
 * position" while a refresh locates (the device has no result then).
 */
export function usePlaceOrigin(forgetList: () => void, approximateBefore: boolean) {
  const queryClient = useQueryClient();
  const { place, placeRef, setPlace } = useChosenPlace();
  const device = useCurrentPosition();
  const { locate, locateAsync } = device;
  const location = place ? placeLocation(place) : device.result;
  const isLocating = device.isLocating && !place;
  const approximate = location
    ? location.kind === "located" && location.approximate
    : approximateBefore;

  const placeField = usePlaceSearch((chosen) => {
    forgetList();
    // A failed search for this place is still cached (no automatic retry, see
    // NO_AUTOMATIC_REQUESTS) and would be shown again. Choosing means "search here", so drop
    // failures; a successful list stays and spares the request.
    queryClient.removeQueries({
      queryKey: STATIONS_KEY,
      predicate: (query) => query.state.status === "error",
    });
    setPlace(chosen);
  });
  const switchToDevice = () => {
    if (place) {
      setPlace(null);
      placeField.reset(); // the field must not show a place the list is no longer for
    }
    forgetList();
    locate();
  };
  const placeSearch = toPlaceSearchModel(placeField, place, switchToDevice);
  // Around a place the way back to the device is `placeSearch.onUseDevice`, not this.
  const relocate = place
    ? undefined
    : () => {
        // The same position gives the same query key, so a cached (or failed) entry would
        // answer without a new request. Dropping the entries makes "locate again" search again.
        queryClient.removeQueries({ queryKey: STATIONS_KEY });
        switchToDevice();
      };
  return {
    place,
    placeRef,
    location,
    isLocating,
    approximate,
    locateAsync,
    placeSearch,
    switchToDevice,
    relocate,
  };
}

function toPlaceSearchModel(
  placeField: ReturnType<typeof usePlaceSearch>,
  place: PlaceResult | null,
  onUseDevice: () => void,
): PlaceSearchModel {
  return {
    query: placeField.query,
    onQueryChange: placeField.setQuery,
    onSubmit: placeField.submit,
    problem: placeField.problem,
    choices: placeField.choices,
    onChoose: placeField.choose,
    onCancelChoice: placeField.cancelChoice,
    originLabel: place?.label ?? null,
    onUseDevice,
  };
}
