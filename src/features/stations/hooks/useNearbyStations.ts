import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { useActiveVehicle } from "@/features/vehicles/hooks/useActiveVehicle";

import type { RadiusKm, StationSortOrder } from "../logic/sortStations";
import { toStationsView, DEFAULT_FUEL_TYPE, DEFAULT_SEARCH_OPTIONS } from "../logic/stationsView";
import type { FuelType, StationSearch, StationsSelection } from "../types";
import { useCurrentPosition } from "./useCurrentPosition";
import { refetchStations, STATIONS_KEY, useStations } from "./useStations";

/** The fuel chip the user tapped, tied to the vehicle that was active then (null: none). */
type FuelChoice = { vehicleId: string | null; fuelType: FuelType };

/**
 * ViewModel of the station list (M9): "Meinen Standort verwenden" locates the device, the
 * position starts the price search. Nothing runs on mount, both steps only start on a tap.
 * The chips are plain screen state (`selection`): fuel (until chosen, the one of the active
 * vehicle) and order only re-sort the cached list, a new radius is a new search.
 * `refresh` (pull-to-refresh) locates again and asks the prices anew without clearing the
 * cache first: the old list stays on screen and is the fallback if the request fails.
 */
export function useNearbyStations() {
  const queryClient = useQueryClient();
  const vehicle = useActiveVehicle();
  const vehicleId = vehicle?.id ?? null;
  const [fuelChoice, setFuelChoice] = useState<FuelChoice | null>(null);
  const [radiusKm, setRadiusKm] = useState<RadiusKm>(DEFAULT_SEARCH_OPTIONS.radiusKm);
  const [sortOrder, setSortOrder] = useState<StationSortOrder>(DEFAULT_SEARCH_OPTIONS.sortOrder);
  // A chip choice only counts for the vehicle it was made for: after switching the vehicle
  // (or when it loads late) the fuel of the now active vehicle applies again.
  const fuelType =
    fuelChoice && fuelChoice.vehicleId === vehicleId
      ? fuelChoice.fuelType
      : (vehicle?.fuelType ?? DEFAULT_FUEL_TYPE);
  const selection: StationsSelection = { fuelType, radiusKm, sortOrder };
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { locate, locateAsync, isLocating, result: location } = useCurrentPosition();
  const search: StationSearch | null =
    location?.kind === "located" ? { position: location.position, radiusKm } : null;
  const prices = useStations(search, selection, isRefreshing);
  const view = toStationsView({
    isLocating,
    isRefreshing,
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
    setFuelType: (chosen: FuelType) => setFuelChoice({ vehicleId, fuelType: chosen }),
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
    refresh: async () => {
      if (isRefreshing) return;
      setIsRefreshing(true);
      try {
        const outcome = await locateAsync();
        if (outcome?.kind === "located") {
          await refetchStations(queryClient, { position: outcome.position, radiusKm });
        }
      } catch {
        // Not swallowed: the failed request sits in the query, the view shows it (refreshFailed).
      } finally {
        setIsRefreshing(false);
      }
    },
  };
}
