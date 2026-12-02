import { useMemo } from "react";

import { useRefuelings } from "@/features/refuelings/hooks/useRefuelings";
import type { Vehicle } from "@/features/vehicles/types";

import { clampYear, firstRefuelingYear, yearRange } from "../logic/yearRange";
import { yearStats } from "../logic/yearStats";

/**
 * The year statistics of a vehicle (M12), derived from the cached refueling list like the home
 * overview. `stats` is undefined until the list is loaded; `isEmpty` means no refuelings at all.
 * `range` is the years to choose from; a requested year outside of it (other vehicle, new year,
 * deleted refueling) is clamped, `stats.year` is the year actually shown.
 */
export function useYearStats(vehicle: Vehicle, requestedYear: number, currentYear: number) {
  const refuelings = useRefuelings(vehicle.id);
  const list = refuelings.data;
  const range = yearRange(list ? firstRefuelingYear(list) : undefined, currentYear);
  const year = clampYear(requestedYear, range);
  const stats = useMemo(
    () => (list ? yearStats(list, vehicle.initialOdometerKm, year) : undefined),
    [list, vehicle.initialOdometerKm, year],
  );
  return {
    stats,
    range,
    isEmpty: list?.length === 0,
    isError: refuelings.isError,
    isFetching: refuelings.isFetching,
    refetch: refuelings.refetch,
  };
}
