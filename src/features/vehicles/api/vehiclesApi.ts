import type { Tables, TablesInsert } from "@/lib/database.types";
import { listRefuelingIds } from "@/features/refuelings/api/refuelingsApi";
import { removeReceiptObjects } from "@/features/refuelings/api/receiptsApi";
import { supabase } from "@/lib/supabase";

import type { Vehicle, VehicleInput } from "../types";

// Repository for the vehicles table (ADR 0006). RLS returns and changes only the signed-in
// user's rows (M14). Every function throws the Supabase error; the hooks show a text instead.

/** A database row as the app's Vehicle. The amounts keep their database units (ADR 0012). */
function toVehicle(row: Tables<"vehicles">): Vehicle {
  return {
    id: row.id,
    name: row.name,
    fuelType: row.fuel_type,
    initialOdometerKm: row.initial_odometer_km,
    tankCapacityMl: row.tank_capacity_ml,
    makeModel: row.make_model,
    licensePlate: row.license_plate,
    manufacturerConsumptionMlPer100Km: row.manufacturer_consumption_ml_per_100km,
    createdAt: row.created_at,
  };
}

/** Only the columns the user sets: user_id and created_at are never sent, the id only on create. */
type VehicleRow = Omit<TablesInsert<"vehicles">, "id" | "user_id" | "created_at">;

/** The columns the user sets. user_id is filled in by the database (default auth.uid()). */
function toRow(input: VehicleInput): VehicleRow {
  return {
    name: input.name,
    fuel_type: input.fuelType,
    initial_odometer_km: input.initialOdometerKm,
    tank_capacity_ml: input.tankCapacityMl,
    make_model: input.makeModel,
    license_plate: input.licensePlate,
    manufacturer_consumption_ml_per_100km: input.manufacturerConsumptionMlPer100Km,
  };
}

/** All vehicles of the signed-in user, oldest first; the id makes equal creation times stable. */
export async function listVehicles(): Promise<Vehicle[]> {
  const { data, error } = await supabase
    .from("vehicles")
    .select()
    .order("created_at")
    .order("id");
  if (error) throw error;
  return data.map(toVehicle);
}

/**
 * One vehicle by id, or null if there is none or RLS hides it (it belongs to someone else).
 * Used to find out whether an earlier save attempt went through (ADR 0017).
 */
export async function getVehicle(id: string): Promise<Vehicle | null> {
  const { data, error } = await supabase.from("vehicles").select().eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? toVehicle(data) : null;
}

/**
 * Saves a new vehicle and returns it as stored, with the creation time. The caller creates the
 * id (a UUID) before the first attempt, so a repeated attempt is the same vehicle (ADR 0017).
 */
export async function createVehicle(id: string, input: VehicleInput): Promise<Vehicle> {
  const { data, error } = await supabase
    .from("vehicles")
    .insert({ ...toRow(input), id })
    .select()
    .single();
  if (error) throw error;
  return toVehicle(data);
}

/**
 * Deletes a vehicle. The database deletes its refuelings with it and clears it as the active
 * vehicle (foreign keys, ADR 0012). A vehicle that is already gone is no error: the result is
 * the same.
 *
 * The cascade does not touch Storage, so the photos of its refuelings are removed first, in one
 * call (their names follow from the refueling ids). The ids and the photo delete come from the
 * refuelings feature, which owns the receipts (api to api, no hook in between); once the
 * vehicle row is gone the refuelings and their ids are gone too. If the photo delete fails,
 * nothing else is deleted and a retry finds the same ids.
 */
export async function deleteVehicle(id: string): Promise<void> {
  await removeReceiptObjects(await listRefuelingIds(id));
  const { error } = await supabase.from("vehicles").delete().eq("id", id);
  if (error) throw error;
}

/**
 * Replaces the user's values of a vehicle and returns it as stored. A vehicle that is gone or
 * belongs to someone else matches no row, so `single()` fails and the error is thrown.
 */
export async function updateVehicle(id: string, input: VehicleInput): Promise<Vehicle> {
  const { data, error } = await supabase
    .from("vehicles")
    .update(toRow(input))
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return toVehicle(data);
}
