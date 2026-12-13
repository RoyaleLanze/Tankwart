import { useMemo } from "react";

import { useRefuelings } from "@/features/refuelings/hooks/useRefuelings";
import type { Vehicle } from "@/features/vehicles/types";
import { useToday } from "@/lib/useToday";

import { fullTankRangeKm } from "../logic/fullTankRange";
import { compareWithManufacturer } from "../logic/manufacturerComparison";
import { homeOverview } from "../logic/overview";

/**
 * The home overview of a vehicle (M8), derived from the cached refueling list like the history.
 * `overview` is undefined until the list is loaded; `isEmpty` tells "no refuelings at all" apart
 * from "none this month".
 */
export function useHomeOverview(vehicle: Vehicle) {
  const refuelings = useRefuelings(vehicle.id);
  const list = refuelings.data;
  const today = useToday();
  const overview = useMemo(
    () => (list ? homeOverview(list, vehicle.initialOdometerKm, today) : undefined),
    [list, vehicle.initialOdometerKm, today],
  );
  const averageConsumption = overview?.averageConsumptionMlPer100Km ?? null;
  const rangeKm = useMemo(
    () => fullTankRangeKm(vehicle.tankCapacityMl, averageConsumption),
    [vehicle.tankCapacityMl, averageConsumption],
  );
  const manufacturerMlPer100Km = vehicle.manufacturerConsumptionMlPer100Km;
  const manufacturerComparison = useMemo(
    () => compareWithManufacturer(averageConsumption, manufacturerMlPer100Km),
    [averageConsumption, manufacturerMlPer100Km],
  );
  return {
    overview,
    rangeKm,
    manufacturerComparison,
    isEmpty: list?.length === 0,
    isError: refuelings.isError,
    refetch: refuelings.refetch,
  };
}
