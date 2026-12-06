// Why sending a new refueling failed, as a code that survives being stored (ADR 0023).
import { saveErrorKind, saveFieldError, type SaveErrorKind } from "./saveError";

/**
 * - odometerDuplicateSameDay: the database refused the odometer (same vehicle, day and km)
 * - network, rejected, gone: as in saveErrorKind
 * - foreignUser: the refueling was recorded by another user than the one signed in now, or
 *   nobody is signed in; it is never sent
 */
export type SendErrorCode = "odometerDuplicateSameDay" | SaveErrorKind | "foreignUser";

const SEND_ERROR_CODES: readonly SendErrorCode[] = [
  "odometerDuplicateSameDay",
  "network",
  "rejected",
  "gone",
  "foreignUser",
];

/**
 * The error a failed send throws. The waiting refuelings are stored as JSON, and a Supabase
 * error would lose its message there (the constraint name is only in the message). So the code
 * is decided before storing, and `code` is the only field JSON keeps (message and stack of an
 * Error are not enumerable).
 */
export class SendError extends Error {
  readonly code: SendErrorCode;

  constructor(code: SendErrorCode) {
    super(`Sending the refueling failed: ${code}`);
    this.code = code;
  }
}

/** The code for an error thrown while sending (Supabase, network or a SendError). */
export function toSendErrorCode(error: unknown): SendErrorCode {
  if (error instanceof SendError) return error.code;
  if (saveFieldError(error)) return "odometerDuplicateSameDay";
  return saveErrorKind(error);
}

/**
 * The code of a send error, also after it was stored and read back as a plain object; null for
 * anything else. Other errors have a `code` too (Postgres, PostgREST), hence the check.
 */
export function sendErrorCodeOf(error: unknown): SendErrorCode | null {
  if (typeof error !== "object" || error === null || !("code" in error)) return null;
  const code = SEND_ERROR_CODES.find((known) => known === error.code);
  return code ?? null;
}

/** At most this many automatic retries of a waiting refueling, only after network errors. */
export const MAX_SEND_RETRIES = 3;

/**
 * Whether TanStack retries a send: only a lost request, never an answer of the server. Safe,
 * because a retry sends the same id and an existing row is read back instead of inserted twice.
 */
export function shouldRetrySend(failureCount: number, error: unknown): boolean {
  return failureCount < MAX_SEND_RETRIES && sendErrorCodeOf(error) === "network";
}
