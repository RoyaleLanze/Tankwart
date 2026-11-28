// Checks a vehicle edit against the vehicle's existing refuelings (M4, issue #78). The vehicle
// schema only validates the vehicle on its own; these rules need the refuelings, so the caller
// passes them in. Errors are codes (ADR 0014), keyed by the form field they belong to.
import { maxVolumeMl, minTankCapacityMl } from "@/features/refuelings/logic/rules";
import type { Refueling } from "@/features/refuelings/types";

import type { VehicleInput } from "../types";
import type { VehicleFormValues } from "./vehicleSchema";

export type EditedVehicle = Pick<VehicleInput, "initialOdometerKm" | "tankCapacityMl">;
export type EditCheckRefueling = Pick<Refueling, "odometerKm" | "volumeMl">;

export type VehicleEditErrorCode = "initialOdometerAboveRefueling" | "tankCapacityBelowRefueling";

/** The limit is in the unit of the field: km for the odometer, ml for the tank capacity. */
export type VehicleEditError = { code: VehicleEditErrorCode; limit: number };

/** Form field names, as in `VehicleFormValues`. */
export type VehicleEditErrors = Partial<
  Record<
    Extract<keyof VehicleFormValues, "initialOdometerKm" | "tankCapacityLiters">,
    VehicleEditError
  >
>;

/** The UI shows liters with one decimal (`formatLiters`); a shown limit must round up to it. */
const SHOWN_LITER_STEP_ML = 100;

/**
 * Errors for fields whose new value would make an existing refueling invalid: an initial
 * odometer above the lowest refueling odometer, or a tank in which a refueling would be
 * above 110 %. Values equal to the limit are fine, like in the refueling rules. Each error
 * names the limit the value must keep. The tank limit is rounded up to the shown precision,
 * so typing exactly what the message says passes.
 */
export function vehicleEditErrors(
  vehicle: EditedVehicle,
  refuelings: readonly EditCheckRefueling[],
): VehicleEditErrors {
  const errors: VehicleEditErrors = {};
  if (refuelings.length === 0) return errors;

  const lowestOdometerKm = Math.min(...refuelings.map((r) => r.odometerKm));
  if (vehicle.initialOdometerKm > lowestOdometerKm) {
    errors.initialOdometerKm = {
      code: "initialOdometerAboveRefueling",
      limit: lowestOdometerKm,
    };
  }
  const largestVolumeMl = Math.max(...refuelings.map((r) => r.volumeMl));
  if (largestVolumeMl > maxVolumeMl(vehicle.tankCapacityMl)) {
    errors.tankCapacityLiters = {
      code: "tankCapacityBelowRefueling",
      limit:
        Math.ceil(minTankCapacityMl(largestVolumeMl) / SHOWN_LITER_STEP_ML) * SHOWN_LITER_STEP_ML,
    };
  }
  return errors;
}
