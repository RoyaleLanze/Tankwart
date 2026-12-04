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
 * Whether the stored list has to be read: after a failed search, and while the retry of a
 * stored list runs. TanStack drops the `error` of a query without data when it is fetched
 * again, so that retry looks like plain loading; `failureShown` says it is not.
 * The same holds for a pull on the stored list, and when its locating step finds no fix
 * (`unavailable`). `failureShown` then stays on on purpose: the stored list is still the
 * state shown, and a fuel change only re-sorts that same list.
 */
export function needsStoredPrices(view: StationsView, failureShown: boolean): boolean {
  if (view.kind === "error") return true;
  if (!failureShown) return false;
  return view.kind === "loading" || isUnavailable(view);
}

function isUnavailable(view: StationsView): boolean {
  return view.kind === "locationProblem" && view.problem === "unavailable";
}

/**
 * Only the plain error state is replaced: a list on screen, a denied location (no search was
 * made) and loading stay as they are. The stored list is never shown without a failed search
 * the user started (M9). The exception is the retry or pull of the stored list itself: it
 * stays on screen with `refreshing`, and also when a pull finds no fix (`unavailable`, like
 * the normal list). The caller reads `stored` for it only then, see `needsStoredPrices`.
 */
export function withStoredPrices(
  view: StationsView,
  stored: StoredPrices | null,
  order: { fuelType: FuelType; sortOrder: StationSortOrder },
): StationsView {
  if (!stored) return view;
  if (view.kind === "error" && !CODES_WITH_STORED_LIST.includes(view.code)) return view;
  if (view.kind !== "error" && view.kind !== "loading" && !isUnavailable(view)) return view;
  const stations = sortStations(stored.list.stations, order.fuelType, order.sortOrder);
  return {
    kind: "storedList",
    list: { ...stored.list, stations },
    origin: stored.origin,
    refreshing: view.kind === "loading",
  };
}
