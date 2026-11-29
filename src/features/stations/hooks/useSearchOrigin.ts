import { useState } from "react";

import { useOnDemandMutation } from "@/lib/useOnDemandMutation";

import { geocodePlace } from "../api/geocode";
import { normalizePlaceQuery, toSearchOrigin, type PlaceResult } from "../logic/searchOrigin";
import { useCurrentPosition } from "./useCurrentPosition";

/** Which action ran last: the device location or the place field. */
type OriginSource = "device" | "place";

/**
 * Where the station search starts (M9): the device or a typed place. The latest user action
 * decides; both only run on a tap or submit, never on mount or while typing. `outcome` is the
 * result of that action, `origin` the usable position out of it (null while there is none).
 * The text of the place field is kept here, so it survives the loading and problem screens.
 */
export function useSearchOrigin() {
  const [source, setSource] = useState<OriginSource>("device");
  const [placeQuery, setPlaceQuery] = useState("");
  const device = useCurrentPosition();
  const place = useOnDemandMutation<string, PlaceResult>(geocodePlace);
  const outcome = source === "place" ? place.data : device.result;

  return {
    outcome,
    origin: toSearchOrigin(outcome),
    isLocating: device.isLocating,
    isGeocoding: place.isPending,
    placeQuery,
    setPlaceQuery,
    locate: () => {
      setSource("device");
      setPlaceQuery(""); // the field must not show a place the list is no longer for
      device.locate();
    },
    searchPlace: () => {
      const query = normalizePlaceQuery(placeQuery);
      if (!query) return;
      setSource("place");
      place.run(query);
    },
  };
}
