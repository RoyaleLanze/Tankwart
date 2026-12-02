import { useMemo } from "react";

import { bargainIds } from "@/features/stats/logic/monthComparison";
import type { Vehicle } from "@/features/vehicles/types";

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
  return {
    sections,
    bargains,
    isError: refuelings.isError,
    isFetching: refuelings.isFetching,
    refetch: refuelings.refetch,
  };
}
