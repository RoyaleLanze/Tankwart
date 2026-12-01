/** Postgres error code for a violated unique constraint. */
const UNIQUE_VIOLATION = "23505";

/**
 * True if the Supabase error is a unique violation of this constraint. PostgREST does not report
 * the constraint separately, only inside the message.
 */
export function hasUniqueViolation(error: unknown, constraint: string): boolean {
  if (typeof error !== "object" || error === null) return false;
  if (!("code" in error) || error.code !== UNIQUE_VIOLATION) return false;
  if (!("message" in error) || typeof error.message !== "string") return false;
  return error.message.includes(constraint);
}
