// Texts of the stations feature (ADR 0014, 0016). The API only knows codes; they map to i18n
// keys here and the wording lives in src/locales.
import { i18n, translate, type TextKey } from "@/lib/i18n";

import { SUGGESTION_RADIUS_KM } from "./logic/nearestStation";
import type { StationsErrorCode } from "./logic/pricesErrors";
import type { StationSuggestion } from "./logic/stationSuggestion";

/** Source note under every price list (ADR 0005, CC BY 4.0). */
export const PRICE_SOURCE_TEXT = i18n.t("stations.priceSource");

// For errors the user cannot fix: setup or programming errors, which a later try may solve.
const GENERIC_ERROR_KEY: TextKey = "stations.errors.generic";

// Record over the full union: a new code without a key is a type error.
const ERROR_KEYS: Record<StationsErrorCode, TextKey> = {
  methodNotAllowed: GENERIC_ERROR_KEY,
  unauthorized: "stations.errors.unauthorized",
  invalidInput: GENERIC_ERROR_KEY,
  outsideGermany: "stations.errors.outsideGermany",
  stationNotFound: "stations.errors.stationNotFound",
  missingApiKey: GENERIC_ERROR_KEY,
  upstreamUnavailable: "stations.errors.upstreamUnavailable",
  rateLimited: "stations.errors.rateLimited",
  internalError: GENERIC_ERROR_KEY,
  network: "common.networkError",
  unknown: GENERIC_ERROR_KEY,
};

export function stationsErrorText(code: StationsErrorCode): string {
  return translate(ERROR_KEYS[code]);
}

/** The hint under the station field when "Nächste Tankstelle" brought no station. */
export function suggestionHintText(
  suggestion: Exclude<StationSuggestion, { kind: "found" }>,
): string {
  switch (suggestion.kind) {
    case "none":
      return translate("refuelingForm.nearestStationNone", { radius: SUGGESTION_RADIUS_KM });
    case "error":
      return stationsErrorText(suggestion.code);
    case "location": {
      const { problem } = suggestion;
      if (problem.kind === "denied" && !problem.canAskAgain) {
        return translate("stations.location.deniedSettings");
      }
      return translate(`stations.location.${problem.kind}`);
    }
  }
}
