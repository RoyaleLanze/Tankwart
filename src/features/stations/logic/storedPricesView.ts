// Decides whether a failed price search shows the stored list (M15). Pure.
import type { FuelType } from "../types";
import type { StoredPrices } from "./priceCache";
import type { StationsErrorCode } from "./pricesErrors";
import { sortStations, type StationSortOrder } from "./sortStations";
import type { StationsView } from "./stationsView";

/** Searching a place outside Germany is a wrong input; an old list is no answer to it. */
const CODES_WITHOUT_STORED_LIST: readonly StationsErrorCode[] = ["outsideGermany"];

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
  if (view.kind !== "error" || !stored || CODES_WITHOUT_STORED_LIST.includes(view.code)) {
    return view;
  }
  const stations = sortStations(stored.list.stations, order.fuelType, order.sortOrder);
  return { kind: "storedList", list: { ...stored.list, stations }, origin: stored.origin };
}
