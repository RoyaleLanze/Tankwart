// What to make of a failed insert with an existing id (ADR 0017): the row read back decides.
import { hasUniqueViolation } from "@/lib/uniqueViolation";

import type { Vehicle, VehicleInput } from "../types";

/** The primary key: the same id was inserted before. */
const PRIMARY_KEY_CONSTRAINT = "vehicles_pkey";

/**
 * True if the insert failed because a row with this id exists. That can mean an earlier attempt
 * went through although the app never saw the answer; the caller reads the row to find out.
 */
export function isAlreadySaved(error: unknown): boolean {
  return hasUniqueViolation(error, PRIMARY_KEY_CONSTRAINT);
}

/** The result of reading the row with the form's id after the insert said the id exists. */
export type ReadBack =
  { kind: "found"; vehicle: Vehicle } | { kind: "notFound" } | { kind: "failed" };

/**
 * - saved: the row is this form's earlier attempt, nothing more to do
 * - differs: a row with this id exists, but with other values (the user changed the form after
 *   the lost response); it is not overwritten, the user edits it in the settings
 * - failed: the id is taken by a row we cannot see (RLS), or reading failed; the original error
 *   stands and the user may retry with the same id
 */
export type RetryDecision = "saved" | "differs" | "failed";

/**
 * Every field of VehicleInput. `satisfies` makes the compiler report a field that is added to
 * or removed from the type but not here, so the comparison cannot silently skip one.
 */
const INPUT_KEYS = {
  name: true,
  fuelType: true,
  initialOdometerKm: true,
  tankCapacityMl: true,
  makeModel: true,
  licensePlate: true,
  manufacturerConsumptionMlPer100Km: true,
} satisfies Record<keyof VehicleInput, true>;

const COMPARED_FIELDS = Object.keys(INPUT_KEYS) as (keyof VehicleInput)[];

export function decideRetry(readBack: ReadBack, input: VehicleInput): RetryDecision {
  if (readBack.kind !== "found") return "failed";
  const { vehicle } = readBack;
  return COMPARED_FIELDS.every((key) => vehicle[key] === input[key]) ? "saved" : "differs";
}

/** Thrown when the vehicle was saved earlier with other values than the form holds now. */
export class SavedButDiffersError extends Error {
  constructor() {
    super("Vehicle already saved with other values");
    this.name = "SavedButDiffersError";
  }
}
