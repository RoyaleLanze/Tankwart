// Why sending a new refueling failed, as a code that survives being stored (ADR 0023).
import { saveErrorKind, saveFieldError, serverErrorCode, type SaveErrorKind } from "./saveError";

/**
 * - odometerDuplicateSameDay: the database refused the odometer (same vehicle, day and km)
 * - network, rejected, gone: as in saveErrorKind
 * - foreignUser: the refueling was recorded by another user than the one signed in now, or
 *   nobody is signed in; it is never sent
 * - sessionExpired: the server refused the token, or refused to renew the session. Not a
 *   refusal of the refueling, so a waiting one is retried (see shouldRetrySend). If the refresh
 *   token itself is invalid, supabase-js signs out; signing out clears the cache, and the waiting
 *   refueling is lost with it (accepted, ADR 0023)
 * - rateLimited: the auth server answered 429 (too many requests) while renewing the session.
 *   It refuses nothing, so the queue retries it like a lost request (shouldRetrySend). In
 *   practice supabase-js only renews an expired token, and after a 429 there it removes the
 *   session itself: the user is signed out and the queue is lost (as for signing out, ADR 0023).
 *   This holds as long as every 429 AuthApiError comes from renewing the token
 * - differs: the id of a waiting refueling exists with other values; that row is not overwritten
 */
export type SendErrorCode =
  | "odometerDuplicateSameDay"
  | SaveErrorKind
  | "foreignUser"
  | "sessionExpired"
  | "rateLimited"
  | "differs";

const SEND_ERROR_CODES: readonly SendErrorCode[] = [
  "odometerDuplicateSameDay",
  "network",
  "rejected",
  "gone",
  "foreignUser",
  "sessionExpired",
  "rateLimited",
  "differs",
];

// supabase-js throws this when the auth server refuses to renew the session (refresh token).
const SESSION_REFUSED_ERROR_NAME = "AuthApiError";

// PostgREST: the JWT could not be decoded, or it has expired.
const EXPIRED_TOKEN_CODES = ["PGRST301", "PGRST303"];

// Too many requests (over_request_rate_limit). Only auth errors carry an HTTP status here.
const HTTP_TOO_MANY_REQUESTS = 429;

function isRateLimited(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  if (!("name" in error) || error.name !== SESSION_REFUSED_ERROR_NAME) return false;
  return "status" in error && error.status === HTTP_TOO_MANY_REQUESTS;
}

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
  if (isRateLimited(error)) return "rateLimited";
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

/**
 * At most this many automatic retries after an expired session; then the refueling stays as
 * failed (not lost) until the user acts. Generous, because renewing may take a few attempts.
 */
export const MAX_SESSION_RETRIES = 10;

/**
 * Whether TanStack retries sending a waiting refueling: a lost or rate-limited request always
 * (offline TanStack pauses instead, networkMode "online"), an expired session up to the limit,
 * never another answer of the server. Safe, because a retry sends the same id, and an existing
 * row is read back instead of inserted twice.
 */
export function shouldRetrySend(failureCount: number, error: unknown): boolean {
  const code = sendErrorCodeOf(error);
  if (code === "sessionExpired") return failureCount < MAX_SESSION_RETRIES;
  return code === "network" || code === "rateLimited";
}
