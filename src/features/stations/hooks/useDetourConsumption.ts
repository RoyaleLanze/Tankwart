import { useMemo } from "react";

import { useRefuelings } from "@/features/refuelings/hooks/useRefuelings";
import type { Vehicle } from "@/features/vehicles/types";
import { useToday } from "@/lib/useToday";

import { detourConsumption } from "../logic/stationCost";

/**
 * The consumption the detour is calculated with (ADR 0022): the 12-month average Home shows,
 * from the cached refuelings of the vehicle, or its manufacturer value. Null without a vehicle
 * or a value. While the refuelings load or after they failed, the manufacturer value stands in
 * (or null); the card then names no reason, only that the detour is not counted.
 */
export function useDetourConsumption(vehicle: Vehicle | undefined): number | null {
  const list = useRefuelings(vehicle?.id).data;
  const today = useToday();
  return useMemo(
    () => (vehicle ? detourConsumption(list, vehicle, today) : null),
    [list, vehicle, today],
  );
}
