import { useRef, useState } from "react";

import type { Vehicle } from "@/features/vehicles/types";

import type { RadiusKm, StationSortOrder } from "../logic/sortStations";
import { DEFAULT_SEARCH_OPTIONS } from "../logic/stationsView";
import type { StationsSelection } from "../types";
import { useFuelChoice } from "./useFuelChoice";
import { useSavings } from "./useSavings";

/**
 * The chips of the station list as plain screen state (`selection`): fuel (until chosen, the
 * one of the active vehicle) and order only re-sort the cached list, a new radius is a new
 * search (`forgetList` runs then).
 */
export function useStationsSelection(vehicle: Vehicle | undefined, forgetList: () => void) {
  const { fuelType, setFuelType } = useFuelChoice(vehicle);
  const [radiusKm, setRadiusState] = useState<RadiusKm>(DEFAULT_SEARCH_OPTIONS.radiusKm);
  const [sortOrder, setSortOrder] = useState<StationSortOrder>(DEFAULT_SEARCH_OPTIONS.sortOrder);
  // A ref: a refresh must see the latest radius after its awaits.
  const radiusRef = useRef(radiusKm);
  // What the order "savings" and the highlight count with: the chosen share of the tank plus the
  // detour (ADR 0022).
  const { settings, detour, refill, change: setSavings } = useSavings(vehicle);
  const selection: StationsSelection = {
    fuelType,
    radiusKm,
    sortOrder,
    ...settings,
    detourIncluded: detour.mode === "included",
  };
  const setRadiusKm = (chosen: RadiusKm) => {
    radiusRef.current = chosen;
    setRadiusState(chosen);
    forgetList();
  };
  return {
    selection,
    settings,
    detour,
    refill,
    radiusRef,
    setFuelType,
    setRadiusKm,
    setSortOrder,
    setSavings,
  };
}

export type SelectionState = ReturnType<typeof useStationsSelection>;
