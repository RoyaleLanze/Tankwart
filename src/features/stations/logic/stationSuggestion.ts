// Outcome of "Nächste Tankstelle" (M5, M15) as a small union, so the form only switches over `kind`.

import type { Station } from "../types";
import type { LocationResult } from "./locationResult";
import { nearestStationWithin } from "./nearestStation";
import type { StationsErrorCode } from "./pricesErrors";

/** The location outcomes that stop the suggestion; `located` goes on to the prices. */
export type SuggestionLocationProblem = Exclude<LocationResult, { kind: "located" }>;

export type StationSuggestion =
  // `approximate`: the user only shared the rough position, so the distance is not exact.
  | { kind: "found"; station: Station; approximate: boolean }
  // The prices came back, but no station is within the suggestion radius.
  | { kind: "none" }
  | { kind: "location"; problem: SuggestionLocationProblem }
  | { kind: "error"; code: StationsErrorCode };

/** The nearest station of a price list as a suggestion, `none` if nothing is within the radius. */
export function suggestionFromStations(
  stations: readonly Station[],
  approximate: boolean,
): StationSuggestion {
  const station = nearestStationWithin(stations);
  return station ? { kind: "found", station, approximate } : { kind: "none" };
}

/** Only a permission blocked for good needs the system settings; asking again would not help. */
export function needsAppSettings(suggestion: StationSuggestion): boolean {
  if (suggestion.kind !== "location") return false;
  return suggestion.problem.kind === "denied" && !suggestion.problem.canAskAgain;
}
