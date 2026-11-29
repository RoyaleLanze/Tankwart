import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { useActiveVehicle } from "@/features/vehicles/hooks/useActiveVehicle";

import type { RadiusKm, StationSortOrder } from "../logic/sortStations";
import { toStationsView, DEFAULT_FUEL_TYPE, DEFAULT_SEARCH_OPTIONS } from "../logic/stationsView";
import type { FuelType, StationSearch, StationsSelection } from "../types";
import { useSearchOrigin } from "./useSearchOrigin";
import { STATIONS_KEY, useStations } from "./useStations";

/** The fuel chip the user tapped, tied to the vehicle that was active then (null: none). */
type FuelChoice = { vehicleId: string | null; fuelType: FuelType };

/**
 * ViewModel of the station list (M9): "Meinen Standort verwenden" locates the device or the
 * user searches a place (useSearchOrigin); that position starts the price search. Nothing runs
 * on mount, both steps only start on a user action.
 * The chips are plain screen state (`selection`): fuel (until chosen, the one of the active
 * vehicle) and order only re-sort the cached list, a new radius is a new search.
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
  const { outcome, origin, locate, isLocating, isGeocoding, ...place } = useSearchOrigin();
  const search: StationSearch | null = origin ? { position: origin.position, radiusKm } : null;
  const prices = useStations(search, selection);
  const view = toStationsView({
    isLocating,
    isGeocoding,
    location: outcome,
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
    approximate: origin?.approximate ?? false,
    /** The typed place the list is for; null for the device location. */
    originPlace: origin?.place ?? null,
    ...place,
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
