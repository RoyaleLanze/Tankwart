// Decides whether a failed price search shows the stored list (M15). Pure.
import type { FuelType, StoredPrices } from "../types";
import type { StationsErrorCode } from "./pricesErrors";
import { sortStations, type StationSortOrder } from "./sortStations";
import type { StationsView } from "./stationsView";

/** Only when the prices could not be reached: other errors (e.g. unauthorized) are shown as they are. */
const CODES_WITH_STORED_LIST: readonly StationsErrorCode[] = [
  "network",
  "upstreamUnavailable",
  "rateLimited",
  "internalError",
  "unknown",
];

/**
 * Only the plain error state is replaced: a list on screen, a denied location (no search was
 * made) and loading stay as they are. The stored list is never shown without a failed search
 * the user started (M9).
 */
export function withStoredPrices(
  view: StationsView,
  stored: StoredPrices | null,
  order: { fuelType: FuelType; sortOrder: StationSortOrder },
): StationsView {
  if (view.kind !== "error" || !stored || !CODES_WITH_STORED_LIST.includes(view.code)) {
    return view;
  }
  const stations = sortStations(stored.list.stations, order.fuelType, order.sortOrder);
  return { kind: "storedList", list: { ...stored.list, stations }, origin: stored.origin };
}
