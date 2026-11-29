import { useMemo } from "react";

import type { Vehicle } from "@/features/vehicles/types";

import { historySections } from "../logic/history";
import type { Refueling } from "../types";
import { useRefuelings } from "./useRefuelings";

/** The history of a vehicle (M6): month sections from the cached refueling list, plus load state. */
export function useHistory(vehicle: Vehicle) {
  const refuelings = useRefuelings(vehicle.id);
  const list = refuelings.data;
  const sections = useMemo(
    () => (list ? historySections<Refueling>(list, vehicle.initialOdometerKm) : undefined),
    [list, vehicle.initialOdometerKm],
  );
  return { sections, isError: refuelings.isError, refetch: refuelings.refetch };
}
