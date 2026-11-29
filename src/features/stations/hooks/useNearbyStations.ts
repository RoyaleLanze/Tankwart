import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useActiveVehicle } from "@/features/vehicles/hooks/useActiveVehicle";
import type { RadiusKm, StationSortOrder } from "../logic/sortStations";
import { toStationsView, DEFAULT_FUEL_TYPE, DEFAULT_SEARCH_OPTIONS } from "../logic/stationsView";
import type { FuelType, StationSearch, StationsSelection } from "../types";
import { useCurrentPosition } from "./useCurrentPosition";
import { STATIONS_KEY, useStations } from "./useStations";

/**
 * ViewModel of the station list (M9): "Meinen Standort verwenden" locates the device, the
 * position starts the price search. Nothing runs on mount, both steps only start on a tap.
 * The chips are plain screen state (`selection`): fuel (until chosen, the one of the active
 * vehicle) and order only re-sort the cached list, a new radius is a new search.
 */
export function useNearbyStations() {
  const queryClient = useQueryClient();
  const vehicleFuel = useActiveVehicle()?.fuelType ?? DEFAULT_FUEL_TYPE;
  const [chosenFuel, setFuelType] = useState<FuelType | null>(null);
  const [radiusKm, setRadiusKm] = useState<RadiusKm>(DEFAULT_SEARCH_OPTIONS.radiusKm);
  const [sortOrder, setSortOrder] = useState<StationSortOrder>(DEFAULT_SEARCH_OPTIONS.sortOrder);
  const selection: StationsSelection = { fuelType: chosenFuel ?? vehicleFuel, radiusKm, sortOrder };
  const { locate, isLocating, result: location } = useCurrentPosition();
  const search: StationSearch | null =
    location?.kind === "located" ? { position: location.position, radiusKm } : null;
  const prices = useStations(search, selection);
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
    selection,
    setFuelType,
    setRadiusKm,
    setSortOrder,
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
