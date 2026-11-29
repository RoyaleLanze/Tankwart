// Which state the station list screen shows (M9, M15). Pure: the hook collects the inputs,
// the screen only switches over `kind`.

import type { FuelType } from "../types";
import type { LocationResult } from "./locationResult";
import type { StationsErrorCode } from "./pricesErrors";
import { DEFAULT_RADIUS_KM, DEFAULT_SORT_ORDER } from "./sortStations";

/** Used without an active vehicle (practically only while signed out). E10 is what most cars take. */
export const DEFAULT_FUEL_TYPE: FuelType = "e10";

/** The fixed search of the first list version; chips for it come with 2b-2. */
export const DEFAULT_SEARCH_OPTIONS = {
  radiusKm: DEFAULT_RADIUS_KM,
  sortOrder: DEFAULT_SORT_ORDER,
} as const;

/** The location outcomes that stop the search; `located` goes on to the prices. */
export type LocationProblem = Exclude<LocationResult["kind"], "located">;

export type StationsView =
  | { kind: "idle" }
  | { kind: "locating" }
  | { kind: "locationProblem"; problem: LocationProblem }
  | { kind: "loading" }
  | { kind: "error"; code: StationsErrorCode }
  | { kind: "empty" }
  | { kind: "list" };

export type StationsViewInput = {
  isLocating: boolean;
  /** The last outcome of locating; undefined before the first tap. */
  location: LocationResult | undefined;
  prices: {
    isFetching: boolean;
    errorCode: StationsErrorCode | null;
    /** Null as long as there is no list. */
    stationCount: number | null;
  };
};

/**
 * A list wins over everything on the price side: with prices in the cache the user sees them,
 * also while they are fetched again. Without a list, a running request is "loading" and only a
 * finished failed one is "error".
 */
export function toStationsView({ isLocating, location, prices }: StationsViewInput): StationsView {
  if (isLocating) return { kind: "locating" };
  if (!location) return { kind: "idle" };
  if (location.kind !== "located") return { kind: "locationProblem", problem: location.kind };
  if (prices.stationCount !== null) {
    return { kind: prices.stationCount === 0 ? "empty" : "list" };
  }
  if (!prices.isFetching && prices.errorCode) return { kind: "error", code: prices.errorCode };
  return { kind: "loading" };
}
