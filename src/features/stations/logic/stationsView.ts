// Which state the station list screen shows (M9, M15). Pure: the hook collects the inputs,
// the screen only switches over `kind`.

import type { FuelType, SearchOrigin, StationList } from "../types";
import type { LocationResult } from "./locationResult";
import type { StationsErrorCode } from "./pricesErrors";
import { DEFAULT_RADIUS_KM, DEFAULT_SORT_ORDER } from "./sortStations";
import type { StationHighlight } from "./stationHighlight";

/** Used without an active vehicle (practically only while signed out). E10 is what most cars take. */
export const DEFAULT_FUEL_TYPE: FuelType = "e10";

/** What the chips start with (M9: 5 km, by price). */
export const DEFAULT_SEARCH_OPTIONS = {
  radiusKm: DEFAULT_RADIUS_KM,
  sortOrder: DEFAULT_SORT_ORDER,
} as const;

/** The location outcomes that stop the search; `located` goes on to the prices. */
export type LocationProblem = Exclude<LocationResult["kind"], "located">;

/** What a list or an empty result says about the latest refresh. */
type RefreshState = {
  /** A request runs (pull, retry): the old state stays on screen meanwhile. */
  refreshing: boolean;
  /** The banner "refresh failed" is shown, also while its retry runs. */
  refreshFailed: boolean;
  /** Why it failed, if known: "unauthorized" offers signing out. Not set for the stored or carried-over failure. */
  failureCode?: StationsErrorCode;
};

export type StationsView =
  | { kind: "idle" }
  | { kind: "locating" }
  | { kind: "locationProblem"; problem: LocationProblem; canAskAgain: boolean }
  /** Not from `toStationsView`: set by `withGrantedPermission` after a denial was lifted in the settings. */
  | { kind: "permissionGranted" }
  | { kind: "loading" }
  | { kind: "error"; code: StationsErrorCode }
  /** No station in the radius. A failed refresh shows as a banner above it, like over a list. */
  | ({ kind: "empty"; fetchedAt: Date } & RefreshState)
  /**
   * The search failed: the list stored on the device is shown instead (M15), see
   * storedPricesView. `refreshing`: a retry runs, the list stays meanwhile.
   */
  | { kind: "storedList"; list: StationList; origin: SearchOrigin; refreshing: boolean }
  | ({
      kind: "list";
      list: StationList;
      /** The cheapest open station of the list (M10), null if no open station has a price. */
      highlight: StationHighlight | null;
      /** The list is for a searched place: its data source is credited under the prices. */
      fromPlace: boolean;
    } & RefreshState);

export type StationsViewInput = {
  isLocating: boolean;
  /** A pull-to-refresh is running (locating and prices): the list stays on screen meanwhile. */
  isRefreshing: boolean;
  /** The last outcome of locating; undefined before the first tap. */
  location: LocationResult | undefined;
  /** Belongs to the list in `prices.list`; passed through to the list view. */
  highlight: StationHighlight | null;
  /** The list is for a searched place, not for the device; passed through to the list view. */
  fromPlace: boolean;
  /**
   * The failure banner was on screen when the running request (retry, pull) started: it stays
   * until the request has succeeded. The query alone cannot say: TanStack drops the `error` of
   * a query without data when it is fetched again, and a refresh locates (and so changes the
   * query) first. It holds the code of that failure ("unknown" if it has none), so the banner
   * keeps its sign-out offer meanwhile; null if no banner was shown.
   */
  failureShown: StationsErrorCode | null;
  prices: {
    isFetching: boolean;
    errorCode: StationsErrorCode | null;
    /** Null as long as there is no list. */
    list: StationList | null;
  };
};

/** Only a denied permission can be final: "don't ask again" leaves the settings as the way out. */
function canAskAgain(location: LocationResult): boolean {
  return location.kind === "denied" ? location.canAskAgain : true;
}

/** The list stays; a failed refresh shows as a banner with the time of the old prices. */
function listView(
  list: StationList,
  flags: Omit<Extract<StationsView, { kind: "list" }>, "kind" | "list">,
): StationsView {
  if (list.stations.length === 0) {
    const { refreshing, refreshFailed, failureCode } = flags;
    return { kind: "empty", fetchedAt: list.fetchedAt, refreshing, refreshFailed, failureCode };
  }
  return { kind: "list", list, ...flags };
}

/**
 * Whether the screen shows a failed search: the "refresh failed" banner over a list or an empty
 * result, or the stored list (it only appears after a failed search). The hook keeps this up
 * while a retry or a pull runs.
 */
export function showsRefreshFailure(view: StationsView): boolean {
  if (view.kind === "storedList") return true;
  return (view.kind === "list" || view.kind === "empty") && view.refreshFailed;
}

/** What `failureShown` takes over from the view when a retry or pull starts. */
export function shownFailure(view: StationsView): StationsErrorCode | null {
  if (!showsRefreshFailure(view)) return null;
  return ("failureCode" in view && view.failureCode) || "unknown";
}

/**
 * A list wins over everything on the price side: with prices in the cache the user sees them,
 * also while they are fetched again (`refreshing`). Without a list, a running request is
 * "loading" and only a finished failed one is "error". A failed refetch while a list exists
 * keeps the old list and flags `refreshFailed`, so the screen can say the prices are old; the
 * same for an empty list. While a request runs the flag stays as it was when it started
 * (`failureShown`): a retry keeps the banner until it succeeds, a pull never adds one.
 * During a pull-to-refresh the list also survives the locating step (the position is unknown
 * for a moment), unlike "locate again" from the empty state, which starts from scratch. If
 * only locating fails with `unavailable` (no fix, a transient problem), the old list stays
 * with the banner; a denied permission or a permission error still shows the explanation.
 * Without a list (stored list shown) `unavailable` gives the problem view here; the hook
 * swaps the stored list back in through `withStoredPrices`.
 * The stored list (no `prices.list`, but `failureShown`) survives a pull the same way: the
 * locating step turns into `loading`, which the caller swaps for the stored list again.
 */
export function toStationsView({
  isLocating,
  isRefreshing,
  location,
  highlight,
  fromPlace,
  failureShown,
  prices,
}: StationsViewInput): StationsView {
  const keepsList = isRefreshing && (prices.list !== null || failureShown !== null);
  if (!keepsList) {
    if (isLocating) return { kind: "locating" };
    if (!location) return { kind: "idle" };
  }
  if (location && location.kind !== "located") {
    if (location.kind === "unavailable" && prices.list) {
      return listView(prices.list, {
        highlight,
        fromPlace,
        refreshing: false,
        refreshFailed: true,
        failureCode: failureShown ?? undefined,
      });
    }
    return { kind: "locationProblem", problem: location.kind, canAskAgain: canAskAgain(location) };
  }
  if (prices.list) {
    const refreshing = isRefreshing || prices.isFetching;
    const failed = refreshing ? failureShown !== null : prices.errorCode !== null;
    const failureCode = (failed && (prices.errorCode ?? failureShown)) || undefined;
    return listView(prices.list, {
      highlight,
      fromPlace,
      refreshing,
      refreshFailed: failed,
      failureCode,
    });
  }
  if (!prices.isFetching && prices.errorCode) return { kind: "error", code: prices.errorCode };
  return { kind: "loading" };
}
