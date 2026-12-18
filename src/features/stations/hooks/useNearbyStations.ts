import { useActiveVehicle } from "@/features/vehicles/hooks/useActiveVehicle";

import { usePlaceOrigin } from "./usePlaceOrigin";
import { useRefreshActions } from "./useRefreshActions";
import { useRefreshState } from "./useRefreshState";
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
  const vehicle = useActiveVehicle();
  const refreshState = useRefreshState();
  const { forgetList, approximateBefore } = refreshState;
  const sel = useStationsSelection(vehicle, forgetList);
  const origin = usePlaceOrigin(forgetList, approximateBefore);
  const { view, list, search, priceRetry } = useStationsView({
    origin,
    selection: sel,
    refreshState,
    tankCapacityMl: vehicle?.tankCapacityMl,
  });
  const { refresh, retry } = useRefreshActions({
    state: refreshState,
    view,
    list,
    origin,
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
    relocate: origin.relocate,
    retry,
    refresh,
  };
}
