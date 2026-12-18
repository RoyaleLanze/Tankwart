import { saveErrorKind } from "./saveError";

/**
 * Why a receipt action failed (ADR 0014: codes, the texts come later). "network" and "rejected"
 * are the kinds of a failed save; the other two are specific to photos.
 */
export type ReceiptErrorCode = "receiptTooLarge" | "receiptNotFound" | "rejected" | "network";

/** The error the receipt API throws, so hooks read `code` instead of Supabase internals. */
export class ReceiptError extends Error {
  readonly code: ReceiptErrorCode;

  constructor(code: ReceiptErrorCode, cause?: unknown) {
    super(`Receipt action failed: ${code}`, { cause });
    this.name = "ReceiptError";
    this.code = code;
  }
}

const HTTP_NOT_FOUND = 404;
const HTTP_REQUEST_TIMEOUT = 408;
const HTTP_PAYLOAD_TOO_LARGE = 413;
const HTTP_TOO_MANY_REQUESTS = 429;
const FIRST_CLIENT_ERROR = 400;
const FIRST_SERVER_ERROR = 500;

/**
 * HTTP status of a Storage error. Storage reports a missing object with status 400 but
 * `statusCode` "404" in the body, so the body value wins.
 */
export function httpStatus(error: unknown): number | null {
  if (typeof error !== "object" || error === null) return null;
  const fromBody = "statusCode" in error ? Number.parseInt(String(error.statusCode), 10) : NaN;
  if (Number.isFinite(fromBody)) return fromBody;
  return "status" in error && typeof error.status === "number" ? error.status : null;
}

/**
 * Sorts a Storage or database error. Without a status (a failed fetch or the timeout from
 * `fetchWithTimeout`), for 408, 429 and 5xx it is a network error the user can retry. Every
 * other 4xx (policy 403, file type 415, expired session 401, ...) is "rejected", as is a rule
 * violation of the database (`saveErrorKind`) and a refueling row that no longer exists.
 */
export function receiptErrorCode(error: unknown): ReceiptErrorCode {
  const status = httpStatus(error);
  if (status === HTTP_PAYLOAD_TOO_LARGE) return "receiptTooLarge";
  if (status === HTTP_NOT_FOUND) return "receiptNotFound";
  if (status !== null) {
    const isRetryable =
      status === HTTP_REQUEST_TIMEOUT ||
      status === HTTP_TOO_MANY_REQUESTS ||
      status >= FIRST_SERVER_ERROR;
    return status >= FIRST_CLIENT_ERROR && !isRetryable ? "rejected" : "network";
  }
  return saveErrorKind(error) === "network" ? "network" : "rejected";
}
