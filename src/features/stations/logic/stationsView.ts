// Which state the station list screen shows (M9, M15). Pure: the hook collects the inputs,
// the screen only switches over `kind`.

import type { FuelType, StationList } from "../types";
import type { LocationResult } from "./locationResult";
import type { StationsErrorCode } from "./pricesErrors";
import type { PlaceProblem, SearchOutcome } from "./searchOrigin";
import { DEFAULT_RADIUS_KM, DEFAULT_SORT_ORDER } from "./sortStations";

/** Used without an active vehicle (practically only while signed out). E10 is what most cars take. */
export const DEFAULT_FUEL_TYPE: FuelType = "e10";

/** What the chips start with (M9: 5 km, by price). */
export const DEFAULT_SEARCH_OPTIONS = {
  radiusKm: DEFAULT_RADIUS_KM,
  sortOrder: DEFAULT_SORT_ORDER,
} as const;

/** The location outcomes that stop the search; `located` goes on to the prices. */
export type LocationProblem = Exclude<LocationResult["kind"], "located">;

export type StationsView =
  | { kind: "idle" }
  | { kind: "locating" }
  | { kind: "geocoding" }
  | { kind: "locationProblem"; problem: LocationProblem; canAskAgain: boolean }
  | { kind: "placeProblem"; problem: PlaceProblem }
  | { kind: "loading" }
  | { kind: "error"; code: StationsErrorCode }
  | { kind: "empty" }
  | { kind: "list"; list: StationList };

export type StationsViewInput = {
  isLocating: boolean;
  isGeocoding: boolean;
  /** The last outcome of locating or of the place search; undefined before the first action. */
  location: SearchOutcome | undefined;
  prices: {
    isFetching: boolean;
    errorCode: StationsErrorCode | null;
    /** Null as long as there is no list. */
    list: StationList | null;
  };
};

/** Only a denied permission can be final: "don't ask again" leaves the settings as the way out. */
function canAskAgain(location: LocationResult): boolean {
  return location.kind === "denied" ? location.canAskAgain : true;
}

/**
 * A list wins over everything on the price side: with prices in the cache the user sees them,
 * also while they are fetched again. Without a list, a running request is "loading" and only a
 * finished failed one is "error". A failed refetch while a list exists keeps the list silently:
 * 2b-2 must show that failure once there is an action that refetches.
 */
export function toStationsView(input: StationsViewInput): StationsView {
  const { isLocating, isGeocoding, location, prices } = input;
  if (isLocating) return { kind: "locating" };
  if (isGeocoding) return { kind: "geocoding" };
  if (!location) return { kind: "idle" };
  if (location.kind === "notFound" || location.kind === "geocoderUnavailable") {
    return { kind: "placeProblem", problem: location.kind };
  }
  if (location.kind !== "located" && location.kind !== "found") {
    return { kind: "locationProblem", problem: location.kind, canAskAgain: canAskAgain(location) };
  }
  if (prices.list) {
    return prices.list.stations.length === 0
      ? { kind: "empty" }
      : { kind: "list", list: prices.list };
  }
  if (!prices.isFetching && prices.errorCode) return { kind: "error", code: prices.errorCode };
  return { kind: "loading" };
}
