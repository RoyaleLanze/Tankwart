// A failed save as a field error, where the database checks a rule the form also checks.
import type { RefuelingErrorCode } from "./rules";
import type { RefuelingFields } from "./schema";

/** Postgres error code for a violated unique constraint. */
const UNIQUE_VIOLATION = "23505";
/** Same vehicle, day and odometer (migration 20261125120000, ADR 0012). */
const DAY_ODOMETER_CONSTRAINT = "refuelings_vehicle_day_odometer_key";

/** The primary key: the same id was inserted before (ADR 0017). */
const PRIMARY_KEY_CONSTRAINT = "refuelings_pkey";

export type SaveFieldError = { field: keyof RefuelingFields; code: RefuelingErrorCode };

/**
 * The field error for a Supabase error thrown while saving, or null for any other error.
 * PostgREST does not report the constraint separately, only inside the message.
 */
export function saveFieldError(error: unknown): SaveFieldError | null {
  return hasUniqueViolation(error, DAY_ODOMETER_CONSTRAINT)
    ? { field: "odometerKm", code: "odometerDuplicateSameDay" }
    : null;
}

function hasUniqueViolation(error: unknown, constraint: string): boolean {
  if (typeof error !== "object" || error === null) return false;
  if (!("code" in error) || error.code !== UNIQUE_VIOLATION) return false;
  if (!("message" in error) || typeof error.message !== "string") return false;
  return error.message.includes(constraint);
}

/**
 * True if the insert failed because a row with this id exists. That can mean an earlier attempt
 * went through although the app never saw the answer; the caller reads the row to find out.
 */
export function isAlreadySaved(error: unknown): boolean {
  return hasUniqueViolation(error, PRIMARY_KEY_CONSTRAINT);
}

/**
 * PostgREST code for `.single()` finding no row. An update of a refueling that was deleted
 * meanwhile, or belongs to someone else (RLS hides it), ends up here.
 */
const NO_ROW_FOUND = "PGRST116";

/** True if an update of one row found nothing: the refueling no longer exists. */
export function isRefuelingGone(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  return "code" in error && error.code === NO_ROW_FOUND;
}

/** Why a save failed, for the text the user sees. */
export type SaveErrorKind = "network" | "rejected" | "session" | "gone";

/** PostgREST: the JWT is invalid (PGRST301) or its claims failed, e.g. expired (PGRST303). */
const SESSION_ERROR_CODES: readonly string[] = ["PGRST301", "PGRST303"];

/**
 * The code of a server answer, or null if there is none. supabase-js does not throw on a failed
 * fetch or a timeout (`fetchWithTimeout`), it returns a plain object with `code: ""`; a thrown
 * TypeError has no code at all. Both mean the request never got an answer.
 */
export function serverErrorCode(error: unknown): string | null {
  if (typeof error !== "object" || error === null) return null;
  if (!("code" in error) || typeof error.code !== "string") return null;
  return error.code === "" ? null : error.code;
}

/**
 * Tells a lost request from an answer. Only an error without a server code is "network": the
 * user can check the connection and retry. Every code means the server answered and said no:
 * "session" for an expired or invalid JWT (sign in again), "rejected" for all others, e.g. input
 * the database refuses (22, 23), missing rights (42501) or a database the API cannot reach
 * (08xxx). A rejected request may still work later, so its text also says to try again.
 */
export function saveErrorKind(error: unknown): SaveErrorKind {
  if (isRefuelingGone(error)) return "gone";
  const code = serverErrorCode(error);
  if (code === null) return "network";
  return SESSION_ERROR_CODES.includes(code) ? "session" : "rejected";
}
