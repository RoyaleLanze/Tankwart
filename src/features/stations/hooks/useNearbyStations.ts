import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";

import { useActiveVehicle } from "@/features/vehicles/hooks/useActiveVehicle";

import { sortStations, type RadiusKm, type StationSortOrder } from "../logic/sortStations";
import { stationHighlight } from "../logic/stationHighlight";
import { toStationsView, DEFAULT_FUEL_TYPE, DEFAULT_SEARCH_OPTIONS } from "../logic/stationsView";
import type { FuelType, StationList, StationSearch, StationsSelection } from "../types";
import { useCurrentPosition } from "./useCurrentPosition";
import { refetchStations, STATIONS_KEY, useStations } from "./useStations";

/** The fuel chip the user tapped, tied to the vehicle that was active then (null: none). */
type FuelChoice = { vehicleId: string | null; fuelType: FuelType };

/**
 * ViewModel of the station list (M9): "Meinen Standort verwenden" locates the device, the
 * position starts the price search. Nothing runs on mount, both steps only start on a tap.
 * The chips are plain screen state (`selection`): fuel (until chosen, the one of the active
 * vehicle) and order only re-sort the cached list, a new radius is a new search.
 * `refresh` (pull-to-refresh, refresh button) locates again and asks the prices anew without
 * clearing the cache first. It usually finds a new position, i.e. a new cache entry without
 * data, so the list shown before is remembered (`previousList`) and stays on screen while the
 * request runs and if it fails (view: list + refreshFailed). Any other search forgets it.
 * `highlight` marks the cheapest open station for the chosen fuel (M10); it follows the chips.
 */
export function useNearbyStations() {
  const queryClient = useQueryClient();
  const vehicle = useActiveVehicle();
  const vehicleId = vehicle?.id ?? null;
  const [fuelChoice, setFuelChoice] = useState<FuelChoice | null>(null);
  const [radiusKm, setRadiusState] = useState<RadiusKm>(DEFAULT_SEARCH_OPTIONS.radiusKm);
  const [sortOrder, setSortOrder] = useState<StationSortOrder>(DEFAULT_SEARCH_OPTIONS.sortOrder);
  // A chip choice only counts for the vehicle it was made for: after switching the vehicle
  // (or when it loads late) the fuel of the now active vehicle applies again.
  const fuelType =
    fuelChoice && fuelChoice.vehicleId === vehicleId
      ? fuelChoice.fuelType
      : (vehicle?.fuelType ?? DEFAULT_FUEL_TYPE);
  const selection: StationsSelection = { fuelType, radiusKm, sortOrder };
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [previousList, setPreviousList] = useState<StationList | null>(null);
  // Refs: a refresh must see the latest radius after its awaits, and two pulls before the next
  // render must not both start (state would still say false).
  const radiusRef = useRef(radiusKm);
  const refreshRunning = useRef(false);
  const { locate, locateAsync, isLocating, result: location } = useCurrentPosition();
  const search: StationSearch | null =
    location?.kind === "located" ? { position: location.position, radiusKm } : null;
  const prices = useStations(search, selection);
  const list =
    prices.data ??
    (previousList && {
      ...previousList,
      stations: sortStations(previousList.stations, fuelType, sortOrder),
    });
  const highlight = list && stationHighlight(list.stations, fuelType, vehicle?.tankCapacityMl);
  const view = toStationsView({
    isLocating,
    isRefreshing,
    location,
    prices: {
      isFetching: prices.isFetching,
      errorCode: prices.error?.code ?? null,
      list,
    },
  });

  const forgetList = () => setPreviousList(null);
  const refresh = async () => {
    if (refreshRunning.current) return;
    refreshRunning.current = true;
    setIsRefreshing(true);
    setPreviousList(list);
    try {
      const outcome = await locateAsync();
      if (outcome?.kind === "located") {
        const { position } = outcome;
        await refetchStations(queryClient, { position, radiusKm: radiusRef.current });
        forgetList();
      }
    } catch {
      // Not swallowed: the failed request sits in the query, the view shows it (refreshFailed).
    } finally {
      refreshRunning.current = false;
      setIsRefreshing(false);
    }
  };

  return {
    view,
    highlight,
    selection,
    setFuelType: (chosen: FuelType) => setFuelChoice({ vehicleId, fuelType: chosen }),
    setRadiusKm: (chosen: RadiusKm) => {
      radiusRef.current = chosen;
      setRadiusState(chosen);
      forgetList();
    },
    setSortOrder,
    approximate: location?.kind === "located" && location.approximate,
    locate: () => {
      forgetList();
      locate();
    },
    relocate: () => {
      // The same position gives the same query key, so a cached (or failed) entry would answer
      // without a new request. Dropping the entries makes "locate again" really search again.
      queryClient.removeQueries({ queryKey: STATIONS_KEY });
      forgetList();
      locate();
    },
    // Without a position (a refresh found none) there is no query to refetch: refresh instead.
    retry: () => (search ? void prices.refetch() : void refresh()),
    refresh,
  };
}
