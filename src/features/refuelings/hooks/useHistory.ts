import { useMemo } from "react";

import { bargainIds } from "@/features/stats/logic/monthComparison";
import type { Vehicle } from "@/features/vehicles/types";

import type { RefuelingConsumption } from "../logic/consumption";
import { consumptionInsights } from "../logic/consumptionTrend";
import { historySections } from "../logic/history";
import { useRefuelings } from "./useRefuelings";

/** The history of a vehicle (M6): month sections from the cached refueling list, plus load state. */
export function useHistory(vehicle: Vehicle) {
  const refuelings = useRefuelings(vehicle.id);
  const list = refuelings.data;
  const sections = useMemo(
    () => (list ? historySections(list, vehicle.initialOdometerKm) : undefined),
    [list, vehicle.initialOdometerKm],
  );
  // Ids of the refuelings cheaper per liter than their month's average (M13).
  const bargains = useMemo(() => (list ? bargainIds(list) : undefined), [list]);
  // Trend against the vehicle average and best value (#298), from the consumption the sections
  // already hold, so the full-tank method runs only once.
  const insights = useMemo(() => {
    if (!sections) return undefined;
    const results = new Map<string, RefuelingConsumption>();
    for (const { refueling, consumption } of sections.flatMap((section) => section.data)) {
      if (consumption) results.set(refueling.id, consumption);
    }
    return consumptionInsights(results);
  }, [sections]);
  return {
    sections,
    bargains,
    insights,
    isError: refuelings.isError,
    isFetching: refuelings.isFetching,
    refetch: refuelings.refetch,
  };
}
