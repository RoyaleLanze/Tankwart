import { useState } from "react";

import type { Vehicle } from "@/features/vehicles/types";

import { DEFAULT_FUEL_TYPE } from "../logic/stationsView";
import type { FuelType } from "../types";

/** The fuel chip the user tapped, tied to the vehicle that was active then (null: none). */
type FuelChoice = { vehicleId: string | null; fuelType: FuelType };

/**
 * The fuel of the station list: the chip the user tapped, else the fuel of the active vehicle.
 * A chip choice only counts for the vehicle it was made for: after switching the vehicle
 * (or when it loads late) the fuel of the now active vehicle applies again.
 */
export function useFuelChoice(vehicle: Vehicle | undefined) {
  const vehicleId = vehicle?.id ?? null;
  const [fuelChoice, setFuelChoice] = useState<FuelChoice | null>(null);
  const fuelType =
    fuelChoice && fuelChoice.vehicleId === vehicleId
      ? fuelChoice.fuelType
      : (vehicle?.fuelType ?? DEFAULT_FUEL_TYPE);
  return {
    fuelType,
    setFuelType: (chosen: FuelType) => setFuelChoice({ vehicleId, fuelType: chosen }),
  };
}
