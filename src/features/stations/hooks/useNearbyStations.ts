import { useQueryClient } from "@tanstack/react-query";

import { useActiveVehicle } from "@/features/vehicles/hooks/useActiveVehicle";

import { usePlaceOrigin } from "./usePlaceOrigin";
import { useRefreshActions } from "./useRefreshActions";
import { useRefreshState } from "./useRefreshState";
import { STATIONS_KEY } from "./useStations";
import { useStationsSelection } from "./useStationsSelection";
import { useStationsView } from "./useStationsView";

/**
 * ViewModel of the station list (M9): "Meinen Standort verwenden" locates the device, the
 * position starts the price search. Nothing runs on mount, both steps only start on a tap.
 * It only composes small hooks, each one documents its part:
 * - useStationsSelection: the chips (fuel, radius, order, savings)
 * - usePlaceOrigin: the search starts at a place or at the device
 * - useStationsView: the price search and the list view
 * - useRefreshState / useRefreshActions: pull-to-refresh and retry
 * Any search other than a refresh forgets the list shown before (`forgetList`).
 */
export function useNearbyStations() {
  const queryClient = useQueryClient();
  const vehicle = useActiveVehicle();
  const refreshState = useRefreshState();
  const { forgetList, approximateBefore } = refreshState;
  const sel = useStationsSelection(vehicle, forgetList);
  const origin = usePlaceOrigin(forgetList, approximateBefore);
  const { view, list, search, priceRetry } = useStationsView({
    origin,
    selection: sel,
    refresh: refreshState,
    tankCapacityMl: vehicle?.tankCapacityMl,
  });
  const { refresh, retry } = useRefreshActions({
    state: refreshState,
    view,
    list,
    approximate: origin.approximate,
    fromPlace: origin.place !== null,
    location: origin.location,
    locateAsync: origin.locateAsync,
    search,
    radiusRef: sel.radiusRef,
    priceRetry,
  });

  return {
    view,
    selection: sel.selection,
    setFuelType: sel.setFuelType,
    setRadiusKm: sel.setRadiusKm,
    setSortOrder: sel.setSortOrder,
    setSavings: sel.setSavings,
    approximate: origin.approximate,
    placeSearch: origin.placeSearch,
    locate: origin.switchToDevice,
    // Around a place the way back to the device is `placeSearch.onUseDevice`, not this.
    relocate: origin.place
      ? undefined
      : () => {
          // The same position gives the same query key, so a cached (or failed) entry would
          // answer without a new request. Dropping the entries makes "locate again" search again.
          queryClient.removeQueries({ queryKey: STATIONS_KEY });
          origin.switchToDevice();
        },
    retry,
    refresh,
  };
}
