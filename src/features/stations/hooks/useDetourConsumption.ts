import { useRefuelings } from "@/features/refuelings/hooks/useRefuelings";
import type { Vehicle } from "@/features/vehicles/types";
import { useToday } from "@/lib/useToday";

import { detourConsumption } from "../logic/stationCost";

/**
 * The consumption the detour is calculated with (ADR 0022): the 12-month average Home shows,
 * from the cached refuelings of the vehicle, or its manufacturer value. Null without a vehicle
 * or a value. While the refuelings load, the manufacturer value stands in.
 */
export function useDetourConsumption(vehicle: Vehicle | undefined): number | null {
  const refuelings = useRefuelings(vehicle?.id);
  const today = useToday();
  if (!vehicle) return null;
  return detourConsumption(refuelings.data, vehicle, today);
}
