// Outcome of "Nächste Tankstelle" (M5, M15) as a small union, so the form only switches over `kind`.

import type { Station } from "../types";
import type { LocationResult } from "./locationResult";
import type { StationsErrorCode } from "./pricesErrors";

/** The location outcomes that stop the suggestion; `located` goes on to the prices. */
export type SuggestionLocationProblem = Exclude<LocationResult, { kind: "located" }>;

export type StationSuggestion =
  | { kind: "found"; station: Station }
  // The prices came back, but no station is within the suggestion radius.
  | { kind: "none" }
  | { kind: "location"; problem: SuggestionLocationProblem }
  | { kind: "error"; code: StationsErrorCode };
