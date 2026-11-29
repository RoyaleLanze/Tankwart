import { geocodeAsync } from "expo-location";

import { withTimeout } from "@/lib/withTimeout";
import { toPlaceResult, type PlaceResult } from "../logic/searchOrigin";

// Place search (ADR 0002): the device geocoder of expo-location, no other service. Only called
// when the user submits the field, never while typing.

/** The Android geocoder can hang without network; after this the user gets "not reachable". */
export const GEOCODE_TIMEOUT_MS = 10 * 1000;

/** Looks up a typed place or postcode. Never throws, a failing geocoder is `geocoderUnavailable`. */
export async function geocodePlace(query: string): Promise<PlaceResult> {
  try {
    return toPlaceResult(query, await withTimeout(geocodeAsync(query), GEOCODE_TIMEOUT_MS));
  } catch (error) {
    if (__DEV__) console.warn("[geocode] lookup failed", error);
    return { kind: "geocoderUnavailable" };
  }
}
