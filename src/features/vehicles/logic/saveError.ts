import { hasUniqueViolation } from "@/lib/uniqueViolation";

/** The primary key: the same id was inserted before (ADR 0017). */
const PRIMARY_KEY_CONSTRAINT = "vehicles_pkey";

/**
 * True if the insert failed because a vehicle with this id exists. That means an earlier attempt
 * of the same form went through although the app never saw the answer.
 */
export function isAlreadySaved(error: unknown): boolean {
  return hasUniqueViolation(error, PRIMARY_KEY_CONSTRAINT);
}
