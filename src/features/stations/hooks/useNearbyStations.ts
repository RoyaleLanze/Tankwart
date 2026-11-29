import { useQueryClient } from "@tanstack/react-query";

import { useActiveVehicle } from "@/features/vehicles/hooks/useActiveVehicle";

import { toStationsView, DEFAULT_FUEL_TYPE, DEFAULT_SEARCH_OPTIONS } from "../logic/stationsView";
import type { StationSearch } from "../types";
import { useCurrentPosition } from "./useCurrentPosition";
import { STATIONS_KEY, useStations } from "./useStations";

/**
 * ViewModel of the station list (M9): "Meinen Standort verwenden" locates the device, the
 * position starts the price search with the fixed defaults (fuel of the active vehicle, 5 km,
 * by price). Nothing runs on mount, both steps only start on a tap.
 */
export function useNearbyStations() {
  const queryClient = useQueryClient();
  const fuelType = useActiveVehicle()?.fuelType ?? DEFAULT_FUEL_TYPE;
  const { locate, isLocating, result: location } = useCurrentPosition();
  const search: StationSearch | null =
    location?.kind === "located"
      ? { position: location.position, radiusKm: DEFAULT_SEARCH_OPTIONS.radiusKm }
      : null;
  const prices = useStations(search, {
    fuelType,
    sortOrder: DEFAULT_SEARCH_OPTIONS.sortOrder,
  });

  const view = toStationsView({
    isLocating,
    location,
    prices: {
      isFetching: prices.isFetching,
      errorCode: prices.error?.code ?? null,
      list: prices.data ?? null,
    },
  });
  return {
    view,
    fuelType,
    radiusKm: DEFAULT_SEARCH_OPTIONS.radiusKm,
    approximate: location?.kind === "located" && location.approximate,
    locate,
    relocate: () => {
      // The same position gives the same query key, so a cached (or failed) entry would answer
      // without a new request. Dropping the entries makes "locate again" really search again.
      queryClient.removeQueries({ queryKey: STATIONS_KEY });
      locate();
    },
    retry: () => void prices.refetch(),
  };
}
