import { useUserRetry } from "@/lib/useUserRetry";

import { sortStations } from "../logic/sortStations";
import { stationHighlight } from "../logic/stationHighlight";
import { needsStoredPrices, withStoredPrices } from "../logic/storedPricesView";
import { toStationsView, type StationsView } from "../logic/stationsView";
import type { StationSearch } from "../types";
import type { usePlaceOrigin } from "./usePlaceOrigin";
import { usePriceCache } from "./usePriceCache";
import type { RefreshState } from "./useRefreshState";
import type { SelectionState } from "./useStationsSelection";
import { useStations } from "./useStations";

type ViewInput = {
  origin: ReturnType<typeof usePlaceOrigin>;
  selection: SelectionState;
  refreshState: RefreshState;
  tankCapacityMl: number | undefined;
};

/**
 * Runs the price search for the origin and the chips and turns the result into the list view.
 * A failed search with no list on screen shows the list stored on the device (usePriceCache).
 * The view carries the highlight of the cheapest open station for the chosen fuel (M10).
 * Returns what the refresh actions need as well (`list`, `search`, `priceRetry`).
 */
export function useStationsView(input: ViewInput) {
  const { origin, selection: sel, refreshState, tankCapacityMl } = input;
  const { place, location, isLocating } = origin;
  const { selection, settings, detour, refill } = sel;
  const { fuelType, radiusKm, sortOrder } = selection;
  const { isRefreshing, previousList, failureShown } = refreshState;
  const search: StationSearch | null =
    location?.kind === "located" ? { position: location.position, radiusKm } : null;
  const prices = useStations(search, { ...selection, refill });
  const priceRetry = useUserRetry(prices.refetch);
  const list =
    prices.data ??
    (previousList && {
      ...previousList,
      stations: sortStations(previousList.stations, fuelType, sortOrder, refill),
    });
  const highlight =
    list &&
    stationHighlight(list.stations, fuelType, tankCapacityMl, detour, settings.tankSharePercent);
  const listView = toStationsView({
    isLocating,
    isRefreshing,
    location,
    highlight,
    fromPlace: place !== null,
    failureShown,
    prices: {
      isFetching: prices.isFetching,
      errorCode: prices.error?.code ?? null,
      list,
    },
  });

  const view = useStoredPricesView({ ...input, listView, prices });
  return { view, list, search, priceRetry };
}

type StoredInput = ViewInput & {
  listView: StationsView;
  prices: ReturnType<typeof useStations>;
};

/**
 * The list view, with the list stored on the device when the search failed (M15). It also ends
 * the carried-over failure flag once a request succeeded.
 */
function useStoredPricesView({
  origin,
  selection: sel,
  refreshState,
  listView,
  prices,
}: StoredInput) {
  const { selection, refill } = sel;
  const { radiusKm } = selection;
  const { isRefreshing, failureShown } = refreshState;
  // A failed search shows the list stored on the device (M15): an older state, never a refetch.
  const stored = usePriceCache(
    prices.data,
    { placeLabel: origin.place?.label ?? null, radiusKm },
    needsStoredPrices(listView, failureShown !== null),
  );
  const view = withStoredPrices(listView, stored, {
    ...selection,
    failureShown: failureShown !== null,
    refill,
  });
  // A request that succeeded ends the carried-over failure: a later search without data (e.g.
  // another position) must not bring the stored list back. While a pull runs the flag is needed.
  const succeeded = prices.data !== undefined && !prices.isFetching && !prices.error;
  if (failureShown !== null && succeeded && !isRefreshing) refreshState.setFailureShown(null);
  return view;
}
