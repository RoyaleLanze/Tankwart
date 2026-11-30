import { searchPlaces, type PlaceResult, type PlaceRow } from "../logic/placeSearch";

// Place search over the bundled GeoNames list (ADR 0018). No network, no permission: it works
// without the location permission and offline (M15).

type PlaceList = { source: string; generatedAt: string; places: PlaceRow[] };

let placeList: PlaceList | undefined;

/** The ~1.4 MB list is parsed on the first search, not when the app starts. */
function loadPlaces(): PlaceRow[] {
  placeList ??= require("../data/places-de.json") as PlaceList;
  return placeList.places;
}

/** Finds up to five places for the input "place or postcode"; empty if nothing matches. */
export function findPlaces(input: string): PlaceResult[] {
  return searchPlaces(loadPlaces(), input);
}
