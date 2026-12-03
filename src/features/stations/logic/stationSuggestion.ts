// Outcome of "Nächste Tankstelle" (M5, M15) as a small union, so the form only switches over `kind`.

import type { Station } from "../types";
import type { LocationResult } from "./locationResult";
import { nearestStationWithin } from "./nearestStation";
import type { StationsErrorCode } from "./pricesErrors";

/** The location outcomes that stop the suggestion; `located` goes on to the prices. */
export type SuggestionLocationProblem = Exclude<LocationResult, { kind: "located" }>;

export type StationSuggestion =
  // `approximate`: the user only shared the rough position, so the distance is not exact.
  // `isPriceFresh` is decided once when the suggestion is made, so hint and form agree on it.
  | {
      kind: "found";
      station: Station;
      approximate: boolean;
      fetchedAt: Date;
      isPriceFresh: boolean;
    }
  // The prices came back, but no station is within the suggestion radius.
  | { kind: "none" }
  | { kind: "location"; problem: SuggestionLocationProblem }
  | { kind: "error"; code: StationsErrorCode };

/**
 * How old a price may be to go into the form without a warning. Equals the server's cache TTL
 * (`CACHE_TTL_MS`, ADR 0015): older lists are expired entries served over the global limit.
 */
export const PRICE_FRESHNESS_MS = 5 * 60 * 1000;

/**
 * True if the prices were fetched at most `PRICE_FRESHNESS_MS` ago; the limit itself is fresh.
 * `fetchedAt` is server time, `now` device time: a clock more than 5 min ahead makes every price
 * stale (only the price is then not taken over), a clock behind makes a future `fetchedAt` fresh.
 * Accepted: Android syncs the clock over the network.
 */
export function isPriceFresh(fetchedAt: Date, now: Date): boolean {
  return now.getTime() - fetchedAt.getTime() <= PRICE_FRESHNESS_MS;
}

type PriceList = { stations: readonly Station[]; fetchedAt: Date };

/** The nearest station of a price list as a suggestion, `none` if nothing is within the radius. */
export function suggestionFromStations(
  { stations, fetchedAt }: PriceList,
  approximate: boolean,
  now: Date = new Date(),
): StationSuggestion {
  const station = nearestStationWithin(stations);
  if (!station) return { kind: "none" };
  return {
    kind: "found",
    station,
    approximate,
    fetchedAt,
    isPriceFresh: isPriceFresh(fetchedAt, now),
  };
}

/** Only a permission blocked for good needs the system settings; asking again would not help. */
export function needsAppSettings(suggestion: StationSuggestion): boolean {
  if (suggestion.kind !== "location") return false;
  return suggestion.problem.kind === "denied" && !suggestion.problem.canAskAgain;
}
