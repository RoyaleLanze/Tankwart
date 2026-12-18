import { useMemo } from "react";

import { bargainIds } from "@/features/stats/logic/monthComparison";
import type { Vehicle } from "@/features/vehicles/types";
import { todayIsoDate } from "@/lib/today";

import type { RefuelingConsumption } from "../logic/consumption";
import { consumptionInsights } from "../logic/consumptionTrend";
import { type HistorySection, historySections, withFailedEntries } from "../logic/history";
import { filterSections, historyStations } from "../logic/historyFilter";
import { useHistoryFilters } from "./useHistoryFilters";
import { useFailedRefuelings, useRefuelings } from "./useRefuelings";

/**
 * The history of a vehicle (M6): month sections from the cached refueling list, plus load state.
 * Failed offline refuelings are rows too, but count in no figure (ADR 0023). The filters by
 * station and period narrow `sections`; `hasEntries` tells an empty history from an empty
 * result. Trend and bargains stay based on the whole history.
 */
export function useHistory(vehicle: Vehicle) {
  const refuelings = useRefuelings(vehicle.id);
  const list = refuelings.data;
  const failed = useFailedRefuelings(vehicle.id, list);
  const allSections = useMemo(
    () =>
      list
        ? withFailedEntries(historySections(list, vehicle.initialOdometerKm), failed)
        : undefined,
    [list, failed, vehicle.initialOdometerKm],
  );
  const stations = useMemo(() => (allSections ? historyStations(allSections) : []), [allSections]);
  const filterState = useHistoryFilters(stations);
  // Read at render and a dependency below: after midnight the period start moves with the next
  // render (no timer, so a screen left untouched keeps the old day until then).
  const today = todayIsoDate();
  const sections = useMemo(
    () => allSections && filterSections(allSections, filterState.filters, today),
    [allSections, filterState.filters, today],
  );
  // Ids of the refuelings cheaper per liter than their month's average (M13).
  const bargains = useMemo(() => (list ? bargainIds(list) : undefined), [list]);
  const insights = useMemo(() => allSections && insightsOf(allSections), [allSections]);
  return {
    sections,
    bargains,
    insights,
    hasEntries: allSections !== undefined && allSections.length > 0,
    stations,
    ...filterState,
    isError: refuelings.isError,
    refetch: refuelings.refetch,
  };
}

/**
 * Trend against the vehicle average and best value (#298), from the consumption the sections
 * already hold, so the full-tank method runs only once.
 */
function insightsOf(sections: readonly HistorySection[]) {
  const results = new Map<string, RefuelingConsumption>();
  for (const { refueling, consumption } of sections.flatMap((section) => section.data)) {
    if (consumption) results.set(refueling.id, consumption);
  }
  return consumptionInsights(results);
}
