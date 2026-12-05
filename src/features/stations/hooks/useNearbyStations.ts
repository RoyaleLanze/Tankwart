import { useQueryClient } from "@tanstack/react-query";
import { useMemo, useRef, useState } from "react";

import { useActiveVehicle } from "@/features/vehicles/hooks/useActiveVehicle";
import { useUserRetry } from "@/lib/useUserRetry";

import { placeLocation } from "../logic/placeQuery";
import type { PlaceResult } from "../logic/placeSearch";
import { sortStations, type RadiusKm, type StationSortOrder } from "../logic/sortStations";
import { savingsVolumeMl } from "../logic/cheapestStation";
import type { Refill } from "../logic/stationCost";
import { stationHighlight } from "../logic/stationHighlight";
import { needsStoredPrices, withStoredPrices } from "../logic/storedPricesView";
import {
  DEFAULT_FUEL_TYPE,
  DEFAULT_SEARCH_OPTIONS,
  showsRefreshFailure,
  toStationsView,
} from "../logic/stationsView";
import type {
  FuelType,
  PlaceSearchModel,
  StationList,
  StationSearch,
  StationsSelection,
} from "../types";
import { useCurrentPosition } from "./useCurrentPosition";
import { useDetourConsumption } from "./useDetourConsumption";
import { usePlaceSearch } from "./usePlaceSearch";
import { usePriceCache } from "./usePriceCache";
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
 * A failed search with no list on screen shows the list stored on the device (usePriceCache);
 * a retry or refresh from it keeps it on screen (refreshing) until new data or an error.
 * The list view carries the highlight of the cheapest open station for the chosen fuel (M10).
 * The search can also start at a place from the place field (`place`, M9 "gesuchter Ort"): it
 * then counts as a located position, so the device is not asked (works without permission,
 * M15). The latest action decides: "Meinen Standort verwenden" drops the place again (and the
 * field text with it; without a place the field is left alone).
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
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [previousList, setPreviousList] = useState<StationList | null>(null);
  // While a refresh locates, the device has no result (`location` is undefined). The hint
  // "approximate position" keeps the state of the position from before instead of blinking away.
  const [approximateBefore, setApproximateBefore] = useState(false);
  // Whether the failure banner was up when the running request (retry, pull) started: it stays
  // until that request succeeded (see StationsViewInput.failureShown).
  const [failureShown, setFailureShown] = useState(false);
  // Refs: a refresh must see the latest radius after its awaits, and two pulls before the next
  // render must not both start (state would still say false).
  const radiusRef = useRef(radiusKm);
  const refreshRunning = useRef(false);
  const [place, setPlace] = useState<PlaceResult | null>(null);
  const device = useCurrentPosition();
  const { locate, locateAsync } = device;
  const location = place ? placeLocation(place) : device.result;
  const isLocating = device.isLocating && !place;
  const approximate = location
    ? location.kind === "located" && location.approximate
    : approximateBefore;
  const search: StationSearch | null =
    location?.kind === "located" ? { position: location.position, radiusKm } : null;
  // What the order "savings" and the highlight count with: 80 % of the tank plus the detour (ADR 0022).
  const consumption = useDetourConsumption(vehicle);
  const tankCapacityMl = vehicle?.tankCapacityMl;
  const refill = useMemo<Refill | undefined>(
    () =>
      tankCapacityMl === undefined
        ? undefined
        : { volumeMl: savingsVolumeMl(tankCapacityMl), consumptionMlPer100Km: consumption },
    [tankCapacityMl, consumption],
  );
  const detourIncluded = refill !== undefined && refill.consumptionMlPer100Km !== null;
  const selection: StationsSelection = { fuelType, radiusKm, sortOrder, detourIncluded };
  const prices = useStations(search, { ...selection, refill });
  const priceRetry = useUserRetry(prices.refetch);
  const list =
    prices.data ??
    (previousList && {
      ...previousList,
      stations: sortStations(previousList.stations, fuelType, sortOrder, refill),
    });
  const highlight = list && stationHighlight(list.stations, fuelType, tankCapacityMl, consumption);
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

  // A failed search shows the list stored on the device (M15): an older state, never a refetch.
  const stored = usePriceCache(
    prices.data,
    { placeLabel: place?.label ?? null, radiusKm },
    needsStoredPrices(listView, failureShown),
  );
  const view = withStoredPrices(listView, stored, { ...selection, failureShown, refill });
  // A request that succeeded ends the carried-over failure: a later search without data (e.g.
  // another position) must not bring the stored list back. While a pull runs the flag is needed.
  const succeeded = prices.data !== undefined && !prices.isFetching && !prices.error;
  if (failureShown && succeeded && !isRefreshing) setFailureShown(false);

  // Every new search starts without the old list and without a carried-over failure banner.
  const forgetList = () => {
    setPreviousList(null);
    setFailureShown(false);
  };
  const placeField = usePlaceSearch((chosen) => {
    forgetList();
    setPlace(chosen);
  });
  const switchToDevice = () => {
    if (place) {
      setPlace(null);
      placeField.reset(); // the field must not show a place the list is no longer for
    }
    forgetList();
    locate();
  };
  const placeSearch: PlaceSearchModel = {
    query: placeField.query,
    onQueryChange: placeField.setQuery,
    onSubmit: placeField.submit,
    problem: placeField.problem,
    choices: placeField.choices,
    onChoose: placeField.choose,
    onCancelChoice: placeField.cancelChoice,
    originLabel: place?.label ?? null,
    onUseDevice: switchToDevice,
  };
  const refresh = async () => {
    if (refreshRunning.current || priceRetry.isRunning()) return;
    refreshRunning.current = true;
    setIsRefreshing(true);
    setFailureShown(showsRefreshFailure(view));
    setPreviousList(list);
    setApproximateBefore(approximate);
    try {
      const outcome = place ? location : await locateAsync();
      if (outcome?.kind === "located") {
        const { position } = outcome;
        await refetchStations(queryClient, { position, radiusKm: radiusRef.current });
        // Not forgetList: it would also clear the flag of a retry running in parallel.
        setPreviousList(null);
      }
    } catch {
      // Not swallowed: the failed request sits in the query, the view shows it (refreshFailed).
    } finally {
      refreshRunning.current = false;
      setIsRefreshing(false);
      setApproximateBefore(false);
    }
  };
  // Without a position (a refresh found none) there is no query to refetch: refresh instead.
  // A second tap while a request runs (retry or refresh) must not start another one: every
  // request counts against the rate limit (M9).
  const retry = () => {
    if (refreshRunning.current || priceRetry.isRunning()) return;
    if (!search) return void refresh();
    setFailureShown(showsRefreshFailure(view));
    void priceRetry.retry();
  };

  return {
    view,
    selection,
    setFuelType: (chosen: FuelType) => setFuelChoice({ vehicleId, fuelType: chosen }),
    setRadiusKm: (chosen: RadiusKm) => {
      radiusRef.current = chosen;
      setRadiusState(chosen);
      forgetList();
    },
    setSortOrder,
    approximate,
    placeSearch,
    locate: switchToDevice,
    // Around a place the way back to the device is `placeSearch.onUseDevice`, not this.
    relocate: place
      ? undefined
      : () => {
          // The same position gives the same query key, so a cached (or failed) entry would
          // answer without a new request. Dropping the entries makes "locate again" search again.
          queryClient.removeQueries({ queryKey: STATIONS_KEY });
          switchToDevice();
        },
    retry,
    refresh,
  };
}
