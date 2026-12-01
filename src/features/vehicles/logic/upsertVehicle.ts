import type { Vehicle } from "../types";

/**
 * The list with this vehicle in it: replaced if its id is there already, otherwise added at the
 * end. A repeated save must not show the vehicle twice.
 */
export function upsertVehicle(vehicles: readonly Vehicle[], vehicle: Vehicle): Vehicle[] {
  return vehicles.some((existing) => existing.id === vehicle.id)
    ? vehicles.map((existing) => (existing.id === vehicle.id ? vehicle : existing))
    : [...vehicles, vehicle];
}
