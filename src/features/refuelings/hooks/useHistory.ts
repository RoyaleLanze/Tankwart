import { useMemo, useState } from "react";

import { bargainIds } from "@/features/stats/logic/monthComparison";
import type { Vehicle } from "@/features/vehicles/types";
import { todayIsoDate } from "@/lib/today";

import type { RefuelingConsumption } from "../logic/consumption";
import { consumptionInsights } from "../logic/consumptionTrend";
import { historySections, withFailedEntries } from "../logic/history";
import {
  ALL_STATIONS,
  filterSections,
  type HistoryFilters,
  historyStations,
  isFiltering,
  NO_HISTORY_FILTERS,
} from "../logic/historyFilter";
import { useFailedRefuelings, useRefuelings } from "./useRefuelings";

/**
 * The history of a vehicle (M6): month sections from the cached refueling list, plus load state.
 * Failed offline refuelings are rows too, but count in no figure (ADR 0023). The filters by
 * station and period (kept only while the screen is open) narrow `sections`; `hasEntries` tells an
 * empty history from an empty result. Trend and bargains stay based on the whole history.
 */
export function useHistory(vehicle: Vehicle) {
  const refuelings = useRefuelings(vehicle.id);
  const list = refuelings.data;
  const failed = useFailedRefuelings(vehicle.id, list);
  const [filters, setFilters] = useState<HistoryFilters>(NO_HISTORY_FILTERS);
  const allSections = useMemo(
    () =>
      list
        ? withFailedEntries(historySections(list, vehicle.initialOdometerKm), failed)
        : undefined,
    [list, failed, vehicle.initialOdometerKm],
  );
  const stations = useMemo(() => (allSections ? historyStations(allSections) : []), [allSections]);
  // A station that left the history (its last refueling deleted) no longer filters.
  const activeFilters = useMemo(
    () =>
      stations.some((station) => station.key === filters.stationKey)
        ? filters
        : { ...filters, stationKey: ALL_STATIONS },
    [filters, stations],
  );
  const sections = useMemo(
    () => (allSections ? filterSections(allSections, activeFilters, todayIsoDate()) : undefined),
    [allSections, activeFilters],
  );
  // Ids of the refuelings cheaper per liter than their month's average (M13).
  const bargains = useMemo(() => (list ? bargainIds(list) : undefined), [list]);
  // Trend against the vehicle average and best value (#298), from the consumption the sections
  // already hold, so the full-tank method runs only once.
  const insights = useMemo(() => {
    if (!allSections) return undefined;
    const results = new Map<string, RefuelingConsumption>();
    for (const { refueling, consumption } of allSections.flatMap((section) => section.data)) {
      if (consumption) results.set(refueling.id, consumption);
    }
    return consumptionInsights(results);
  }, [allSections]);
  return {
    sections,
    bargains,
    insights,
    hasEntries: allSections !== undefined && allSections.length > 0,
    filters: activeFilters,
    isFiltering: isFiltering(activeFilters),
    stations,
    setStationKey: (stationKey: string) => setFilters({ ...activeFilters, stationKey }),
    setPeriod: (period: HistoryFilters["period"]) => setFilters({ ...activeFilters, period }),
    resetFilters: () => setFilters(NO_HISTORY_FILTERS),
    isError: refuelings.isError,
    refetch: refuelings.refetch,
  };
}
