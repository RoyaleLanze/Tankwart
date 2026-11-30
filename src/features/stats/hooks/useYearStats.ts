import { useMemo } from "react";

import { useRefuelings } from "@/features/refuelings/hooks/useRefuelings";
import type { Vehicle } from "@/features/vehicles/types";

import { firstRefuelingYear } from "../logic/yearRange";
import { yearStats } from "../logic/yearStats";

/**
 * The year statistics of a vehicle (M12), derived from the cached refueling list like the home
 * overview. `stats` is undefined until the list is loaded; `isEmpty` means no refuelings at all;
 * `firstYear` is the year of the oldest refueling (undefined while loading or empty).
 */
export function useYearStats(vehicle: Vehicle, year: number) {
  const refuelings = useRefuelings(vehicle.id);
  const list = refuelings.data;
  const stats = useMemo(
    () => (list ? yearStats(list, vehicle.initialOdometerKm, year) : undefined),
    [list, vehicle.initialOdometerKm, year],
  );
  return {
    stats,
    firstYear: list ? firstRefuelingYear(list) : undefined,
    isEmpty: list?.length === 0,
    isError: refuelings.isError,
    refetch: refuelings.refetch,
  };
}
