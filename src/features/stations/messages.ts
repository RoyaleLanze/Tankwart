// Texts of the stations feature (ADR 0014, 0016). The API only knows codes; they map to i18n
// keys here and the wording lives in src/locales.
import {
  formatCentsValue,
  formatDistance,
  formatEuro,
  formatEuroSpoken,
  formatFetchedAt,
  UNIT_CENT,
} from "@/lib/format";
import { i18n, translate, type TextKey } from "@/lib/i18n";
import { FUEL_TYPE_LABELS } from "@/features/vehicles/messages";
import type { FuelType } from "@/features/vehicles/types";

import { SUGGESTION_RADIUS_KM } from "./logic/nearestStation";
import type { StationsErrorCode } from "./logic/pricesErrors";
import type { StationHighlight } from "./logic/stationHighlight";
import { needsAppSettings, type StationSuggestion } from "./logic/stationSuggestion";

/** Source note under every price list (ADR 0005, CC BY 4.0). */
export const PRICE_SOURCE_TEXT = i18n.t("stations.priceSource");

/** Source note for the place list, shown where a searched place is used (GeoNames, CC BY 4.0). */
export const PLACE_SOURCE_TEXT = i18n.t("stations.place.credit");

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

/**
 * 40 → "+4 ct zum günstigsten geöffneten Preis": how much dearer a station is than the cheapest
 * open one (#102).
 */
export function priceGapText(gapTenthCents: number): string {
  return translate("stationCard.priceGap", {
    amount: formatCentsValue(gapTenthCents),
    unit: UNIT_CENT,
  });
}

/** The same for a screen reader: "4 Cent teurer als die günstigste geöffnete Tankstelle". */
export function priceGapSpoken(gapTenthCents: number): string {
  return translate("stationCard.priceGapSpoken", { amount: formatCentsValue(gapTenthCents) });
}

type Savings = NonNullable<StationHighlight["savings"]>;
type DetourMode = StationHighlight["detour"];

// Records over the full union: a new detour mode without a key is a type error.
const CHEAPEST_KEYS: Record<DetourMode, { badge: TextKey; spoken: TextKey }> = {
  included: { badge: "stationCard.cheapestDetour", spoken: "stationCard.cheapestDetourSpoken" },
  unknown: { badge: "stationCard.cheapest", spoken: "stationCard.cheapestSpoken" },
  off: { badge: "stationCard.cheapest", spoken: "stationCard.cheapestSpoken" },
};
const SAVINGS_KEYS: Record<DetourMode, { shown: TextKey; spoken: TextKey }> = {
  included: { shown: "stationCard.savings", spoken: "stationCard.savingsSpoken" },
  unknown: {
    shown: "stationCard.savingsWithoutDetour",
    spoken: "stationCard.savingsUnknownDetourSpoken",
  },
  off: {
    shown: "stationCard.savingsWithoutDetour",
    spoken: "stationCard.savingsDetourOffSpoken",
  },
};

/** "Günstigste" or "Günstigste inkl. Umweg": the badge of the highlighted card. */
export function cheapestBadgeText(detour: DetourMode): string {
  return translate(CHEAPEST_KEYS[detour].badge);
}

/** The badge as a screen reader says it; it opens the label of the card. */
export function cheapestSpoken(detour: DetourMode): string {
  return translate(CHEAPEST_KEYS[detour].spoken);
}

// One set of parameters for the shown and the spoken savings text; only the amount differs.
const savingsParams = ({ cents, reference }: Savings, formatAmount: (cents: number) => string) => ({
  amount: formatAmount(cents),
  name: reference.name,
  distance: formatDistance(reference.distanceMeters),
});

/** "Spart 2,00 € inkl. Umweg ggü. Aral, 0,8 km": the savings line of the highlighted card. */
export function savingsText(savings: Savings, detour: DetourMode): string {
  return translate(SAVINGS_KEYS[detour].shown, savingsParams(savings, formatEuro));
}

/** The savings line as a screen reader says it; it closes the label of the card. */
export function savingsSpoken(savings: Savings, detour: DetourMode): string {
  return translate(SAVINGS_KEYS[detour].spoken, savingsParams(savings, formatEuroSpoken));
}

/** The hint under the station field of the refueling form; a warning gets color and icon. */
export type SuggestionHint = { text: string; isWarning: boolean };

type NoStation = Exclude<StationSuggestion, { kind: "found" }>;
type Found = Extract<StationSuggestion, { kind: "found" }>;

/** What "Nächste Tankstelle" tells the user: the suggested station, or why there is none. */
export function suggestionHint(suggestion: StationSuggestion, fuelType: FuelType): SuggestionHint {
  if (suggestion.kind === "found") return foundHint(suggestion, fuelType);
  const text = [noStationText(suggestion), translate("refuelingForm.typeFreely")];
  return { text: text.join(HINT_SEPARATOR), isWarning: true };
}

const HINT_SEPARATOR = " ";

function foundHint(found: Found, fuelType: FuelType): SuggestionHint {
  const { station, approximate, fetchedAt, isPriceFresh } = found;
  const noPrice = station.pricesTenthCents[fuelType] === null;
  const stalePrice = !noPrice && !isPriceFresh;
  // Warnings come before "you can change it", which would contradict them otherwise.
  const parts = [
    translate("refuelingForm.nearestStationFound", {
      name: station.name,
      distance: formatDistance(station.distanceMeters),
    }),
    noPrice &&
      translate("refuelingForm.nearestStationNoPrice", { fuel: FUEL_TYPE_LABELS[fuelType] }),
    stalePrice &&
      translate("refuelingForm.nearestStationStalePrice", {
        fetchedAt: formatFetchedAt(fetchedAt),
      }),
    approximate && translate("stations.location.approximate"),
    translate("refuelingForm.nearestStationChangeable"),
  ];
  const isWarning = noPrice || stalePrice || approximate;
  return { text: parts.filter(Boolean).join(HINT_SEPARATOR), isWarning };
}

function noStationText(suggestion: NoStation): string {
  switch (suggestion.kind) {
    case "none":
      return translate("refuelingForm.nearestStationNone", { radius: SUGGESTION_RADIUS_KM });
    case "error":
      // The form has no place picker, so the "choose a place" advice of the list does not fit.
      return suggestion.code === "outsideGermany"
        ? translate("refuelingForm.nearestStationOutsideGermany")
        : stationsErrorText(suggestion.code);
    case "location":
      return translate(
        needsAppSettings(suggestion)
          ? "stations.location.deniedSettings"
          : `stations.location.${suggestion.problem.kind}`,
      );
  }
}
