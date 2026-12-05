import { useRefuelings } from "@/features/refuelings/hooks/useRefuelings";
import type { Vehicle } from "@/features/vehicles/types";

import { detourConsumption } from "../logic/stationCost";

/**
 * The consumption the detour is calculated with (ADR 0022), from the cached refuelings of the
 * vehicle (the entry Home and the history use) or its manufacturer value. Null without a vehicle
 * or a value. While the refuelings load, the manufacturer value stands in.
 */
export function useDetourConsumption(vehicle: Vehicle | undefined): number | null {
  const refuelings = useRefuelings(vehicle?.id);
  if (!vehicle) return null;
  return detourConsumption(refuelings.data, vehicle.manufacturerConsumptionMlPer100Km);
}
