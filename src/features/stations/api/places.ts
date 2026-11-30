import {
  preparePlaces,
  searchPlaces,
  type PlaceResult,
  type PlaceRow,
  type PreparedPlace,
} from "../logic/placeSearch";

// Place search over the bundled GeoNames list (ADR 0018). No network, no permission: it works
// without the location permission and offline (M15).

type PlaceList = { source: string; generatedAt: string; places: PlaceRow[] };

let preparedPlaces: PreparedPlace[] | undefined;

/** The list is parsed and its names folded on the first search (once), not when the app starts. */
function loadPlaces(): PreparedPlace[] {
  preparedPlaces ??= preparePlaces((require("../data/places-de.json") as PlaceList).places);
  return preparedPlaces;
}

/** Finds up to five places for the input "place or postcode"; empty if nothing matches. */
export function findPlaces(input: string): PlaceResult[] {
  return searchPlaces(loadPlaces(), input);
}
