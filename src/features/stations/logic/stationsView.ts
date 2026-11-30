// Which state the station list screen shows (M9, M15). Pure: the hook collects the inputs,
// the screen only switches over `kind`.

import type { FuelType, StationList } from "../types";
import type { LocationResult } from "./locationResult";
import type { StationsErrorCode } from "./pricesErrors";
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
  | { kind: "locationProblem"; problem: LocationProblem; canAskAgain: boolean }
  | { kind: "loading" }
  | { kind: "error"; code: StationsErrorCode }
  | { kind: "empty" }
  | { kind: "list"; list: StationList; refreshing: boolean; refreshFailed: boolean };

export type StationsViewInput = {
  isLocating: boolean;
  /** A pull-to-refresh is running (locating and prices): the list stays on screen meanwhile. */
  isRefreshing: boolean;
  /** The last outcome of locating; undefined before the first tap. */
  location: LocationResult | undefined;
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
 * also while they are fetched again (`refreshing`). Without a list, a running request is
 * "loading" and only a finished failed one is "error". A failed refetch while a list exists
 * keeps the old list and flags `refreshFailed`, so the screen can say the prices are old.
 * During a pull-to-refresh the list also survives the locating step (the position is unknown
 * for a moment), unlike "locate again" from the empty state, which starts from scratch.
 */
export function toStationsView({
  isLocating,
  isRefreshing,
  location,
  prices,
}: StationsViewInput): StationsView {
  const keepsList = isRefreshing && prices.list !== null;
  if (!keepsList) {
    if (isLocating) return { kind: "locating" };
    if (!location) return { kind: "idle" };
  }
  if (location && location.kind !== "located") {
    return { kind: "locationProblem", problem: location.kind, canAskAgain: canAskAgain(location) };
  }
  if (prices.list) {
    if (prices.list.stations.length === 0) return { kind: "empty" };
    return {
      kind: "list",
      list: prices.list,
      refreshing: isRefreshing || prices.isFetching,
      refreshFailed: !prices.isFetching && !isRefreshing && prices.errorCode !== null,
    };
  }
  if (!prices.isFetching && prices.errorCode) return { kind: "error", code: prices.errorCode };
  return { kind: "loading" };
}
