// Why sending a new refueling failed, as a code that survives being stored (ADR 0023).
import { saveErrorKind, saveFieldError, serverErrorCode, type SaveErrorKind } from "./saveError";

/**
 * - odometerDuplicateSameDay: the database refused the odometer (same vehicle, day and km)
 * - network, rejected, gone: as in saveErrorKind
 * - foreignUser: the refueling was recorded by another user than the one signed in now, or
 *   nobody is signed in; it is never sent
 * - sessionExpired: the session could not be renewed or the server refused its token. Not a
 *   refusal of the refueling: a waiting one is sent once the session is renewed (#107, 07.12.)
 * - differs: the id of a waiting refueling exists with other values; that row is not overwritten
 */
export type SendErrorCode =
  "odometerDuplicateSameDay" | SaveErrorKind | "foreignUser" | "sessionExpired" | "differs";

const SEND_ERROR_CODES: readonly SendErrorCode[] = [
  "odometerDuplicateSameDay",
  "network",
  "rejected",
  "gone",
  "foreignUser",
  "sessionExpired",
  "differs",
];

// supabase-js throws this when the auth server refuses to renew the session (refresh token).
const SESSION_REFUSED_ERROR_NAME = "AuthApiError";

// PostgREST: the JWT could not be decoded, or it has expired.
const EXPIRED_TOKEN_CODES = ["PGRST301", "PGRST303"];

function isSessionExpired(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  if ("name" in error && error.name === SESSION_REFUSED_ERROR_NAME) return true;
  return EXPIRED_TOKEN_CODES.includes(serverErrorCode(error) ?? "");
}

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
  if (isSessionExpired(error)) return "sessionExpired";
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

/** At most this many automatic retries of a waiting refueling after network errors. */
export const MAX_SEND_RETRIES = 3;

/**
 * Whether TanStack retries sending a waiting refueling: a lost request up to the limit, and an
 * expired session until it is renewed. Never another answer of the server. Safe, because a retry
 * sends the same id, and an existing row is read back instead of inserted twice.
 */
export function shouldRetrySend(failureCount: number, error: unknown): boolean {
  const code = sendErrorCodeOf(error);
  if (code === "sessionExpired") return true;
  return code === "network" && failureCount < MAX_SEND_RETRIES;
}
