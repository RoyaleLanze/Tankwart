import { useMemo } from "react";

import { useRefuelings } from "@/features/refuelings/hooks/useRefuelings";
import { lastRefueling } from "@/features/refuelings/logic/lastRefueling";
import type { Vehicle } from "@/features/vehicles/types";
import { todayIsoDate } from "@/lib/today";

import { homeOverview } from "../logic/overview";

/**
 * The home overview of a vehicle (M8), derived from the cached refueling list like the history.
 * `overview` is undefined until the list is loaded; `isEmpty` tells "no refuelings at all" apart
 * from "none this month". `latest` comes from the same list, so it costs no extra query.
 */
export function useHomeOverview(vehicle: Vehicle) {
  const refuelings = useRefuelings(vehicle.id);
  const list = refuelings.data;
  const today = todayIsoDate();
  const overview = useMemo(
    () => (list ? homeOverview(list, vehicle.initialOdometerKm, today) : undefined),
    [list, vehicle.initialOdometerKm, today],
  );
  const latest = useMemo(() => (list ? lastRefueling(list) : undefined), [list]);
  return {
    overview,
    latest,
    isEmpty: list?.length === 0,
    isError: refuelings.isError,
    isFetching: refuelings.isFetching,
    refetch: refuelings.refetch,
  };
}
