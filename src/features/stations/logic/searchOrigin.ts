// Where the station search starts: the device or a place the user typed (M9, M15). Pure: the
// geocoder call lives in api/geocode.ts, which passes in what it got.

import type { Coordinates } from "../types";
import type { LocationResult } from "./locationResult";

/** `geocoderUnavailable`: the device geocoder failed or timed out (offline, no Google services). */
export type PlaceResult =
  | { kind: "found"; position: Coordinates; label: string }
  | { kind: "notFound" }
  | { kind: "geocoderUnavailable" };

/** The place outcomes that stop the search; `found` goes on to the prices. */
export type PlaceProblem = Exclude<PlaceResult["kind"], "found">;

/** Where the last search action ended up: the device location or the place search. */
export type SearchOutcome = LocationResult | PlaceResult;

/** The position a search starts from. `place` is null for the device, a label for a typed place. */
export type SearchOrigin = { position: Coordinates; approximate: boolean; place: string | null };

/** The text to geocode, or null if the user typed nothing (no request for an empty field). */
export function normalizePlaceQuery(input: string): string | null {
  const query = input.trim();
  return query === "" ? null : query;
}

/**
 * Geocoder hits to a result: no answer (null) is `geocoderUnavailable`, an empty list is
 * `notFound`, otherwise the first hit wins (the geocoder lists the best match first). The label
 * is what the user typed, so the header shows their own words.
 */
export function toPlaceResult(
  query: string,
  hits: readonly { latitude: number; longitude: number }[] | null,
): PlaceResult {
  if (!hits) return { kind: "geocoderUnavailable" };
  if (hits.length === 0) return { kind: "notFound" };
  return {
    kind: "found",
    position: { lat: hits[0].latitude, lng: hits[0].longitude },
    label: query,
  };
}

/** The start of the price search, or null while there is no usable position. */
export function toSearchOrigin(outcome: SearchOutcome | undefined): SearchOrigin | null {
  if (outcome?.kind === "located") {
    return { position: outcome.position, approximate: outcome.approximate, place: null };
  }
  if (outcome?.kind === "found") {
    return { position: outcome.position, approximate: false, place: outcome.label };
  }
  return null;
}
