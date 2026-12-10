import { useQueryClient } from "@tanstack/react-query";
import { useRef, type RefObject } from "react";

import type { useUserRetry } from "@/lib/useUserRetry";

import type { RadiusKm } from "../logic/sortStations";
import { showsRefreshFailure, type StationsView } from "../logic/stationsView";
import type { StationList, StationSearch } from "../types";
import type { usePlaceOrigin } from "./usePlaceOrigin";
import type { RefreshState } from "./useRefreshState";
import { refetchStations } from "./useStations";

type RefreshInput = {
  state: RefreshState;
  view: StationsView;
  list: StationList | null;
  origin: ReturnType<typeof usePlaceOrigin>;
  search: StationSearch | null;
  /** Latest radius: a refresh must see it after its awaits. */
  radiusRef: RefObject<RadiusKm>;
  priceRetry: ReturnType<typeof useUserRetry>;
};

/**
 * `refresh` (pull-to-refresh, refresh button) locates again and asks the prices anew without
 * clearing the cache first. It usually finds a new position, i.e. a new cache entry without
 * data, so the list shown before is remembered (`previousList`) and stays on screen while the
 * request runs and if it fails (view: list + refreshFailed). `retry` repeats the failed request.
 */
export function useRefreshActions(input: RefreshInput) {
  const queryClient = useQueryClient();
  const { state, view, list, origin, search, radiusRef, priceRetry } = input;
  // A ref: two pulls before the next render must not both start (state would still say false).
  const refreshRunning = useRef(false);

  const refresh = async () => {
    if (refreshRunning.current || priceRetry.isRunning()) return;
    refreshRunning.current = true;
    state.setIsRefreshing(true);
    state.setFailureShown(showsRefreshFailure(view));
    state.setPreviousList(list);
    state.setApproximateBefore(origin.approximate);
    try {
      // Around a place the device is not asked.
      const aroundPlace = origin.place !== null;
      const outcome = aroundPlace ? origin.location : await origin.locateAsync();
      // A place chosen while the device was located wins: no request for the device position.
      const placeChosenMeanwhile = !aroundPlace && origin.placeRef.current !== null;
      if (outcome?.kind === "located" && !placeChosenMeanwhile) {
        const { position } = outcome;
        await refetchStations(queryClient, { position, radiusKm: radiusRef.current });
        // Not forgetList: it would also clear the flag of a retry running in parallel.
        state.setPreviousList(null);
      }
    } catch {
      // Not swallowed: the failed request sits in the query, the view shows it (refreshFailed).
    } finally {
      refreshRunning.current = false;
      state.setIsRefreshing(false);
      state.setApproximateBefore(false);
    }
  };
  // Without a position (a refresh found none) there is no query to refetch: refresh instead.
  // A second tap while a request runs (retry or refresh) must not start another one: every
  // request counts against the rate limit (M9).
  const retry = () => {
    if (refreshRunning.current || priceRetry.isRunning()) return;
    if (!search) return void refresh();
    state.setFailureShown(showsRefreshFailure(view));
    void priceRetry.retry();
  };
  return { refresh, retry };
}
