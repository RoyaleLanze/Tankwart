// Decides whether a failed price search shows the stored list (M15). Pure.
import type { FuelType, StoredPrices } from "../types";
import type { StationsErrorCode } from "./pricesErrors";
import { sortStations, type StationSortOrder } from "./sortStations";
import type { Refill } from "./stationCost";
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
 * Swaps the stored list in where `needsStoredPrices` says it is due, and only there: a list on
 * screen, a denied location (no search was made) and a plain load stay as they are, so the
 * stored list is never shown without a failed search the user started (M9). The exception is
 * the retry or pull of the stored list itself: it stays on screen with `refreshing`, and also
 * when a pull finds no fix (`unavailable`, like the normal list). Errors that are not about
 * unreachable prices (e.g. unauthorized) are shown as they are. The caller reads `stored` only
 * when `needsStoredPrices` holds, but this function does not rely on that.
 */
export function withStoredPrices(
  view: StationsView,
  stored: StoredPrices | null,
  options: {
    fuelType: FuelType;
    sortOrder: StationSortOrder;
    failureShown: boolean;
    /** Feeds the order "savings", as for the live list. */
    refill?: Refill;
  },
): StationsView {
  if (!stored || !needsStoredPrices(view, options.failureShown)) return view;
  if (view.kind === "error" && !CODES_WITH_STORED_LIST.includes(view.code)) return view;
  const stations = sortStations(
    stored.list.stations,
    options.fuelType,
    options.sortOrder,
    options.refill,
  );
  return {
    kind: "storedList",
    list: { ...stored.list, stations },
    origin: stored.origin,
    refreshing: view.kind === "loading",
  };
}
