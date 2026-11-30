// What a submitted place input leads to (M9 "gesuchter Ort"). Pure: the search itself is a
// parameter, so the rules (minimum length, one hit or several) are testable without the list.

import type { Coordinates } from "../types";
import type { LocationResult } from "./locationResult";
import type { PlaceResult } from "./placeSearch";

/** A single letter would match tens of thousands of places; two are enough for "Ulm". */
export const MIN_PLACE_QUERY_LENGTH = 2;

export type PlaceSearchOutcome =
  | { kind: "tooShort" }
  | { kind: "loadError" }
  | { kind: "notFound" }
  | { kind: "chosen"; place: PlaceResult }
  | { kind: "choose"; places: PlaceResult[] };

/**
 * Exactly one hit is used directly, several are offered for choice (decision of 30.11.).
 * `find` may throw (the bundled list is loaded on the first call): that is `loadError`,
 * not an empty result.
 */
export function placeSearchOutcome(
  input: string,
  find: (input: string) => PlaceResult[],
): PlaceSearchOutcome {
  const query = input.trim();
  if (query.length < MIN_PLACE_QUERY_LENGTH) return { kind: "tooShort" };
  let places: PlaceResult[];
  try {
    places = find(query);
  } catch {
    return { kind: "loadError" };
  }
  if (places.length === 0) return { kind: "notFound" };
  if (places.length === 1) return { kind: "chosen", place: places[0] };
  return { kind: "choose", places };
}

/** A chosen place enters the station search like a located device (without the approximate flag). */
export function placeLocation(place: Coordinates): LocationResult {
  return { kind: "located", position: { lat: place.lat, lng: place.lng }, approximate: false };
}
