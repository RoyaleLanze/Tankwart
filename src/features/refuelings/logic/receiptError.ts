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

const HTTP_FORBIDDEN = 403;
const HTTP_NOT_FOUND = 404;
const HTTP_PAYLOAD_TOO_LARGE = 413;
const HTTP_UNSUPPORTED_MEDIA_TYPE = 415;

/**
 * HTTP status of a Storage error. Storage reports a missing object with status 400 but
 * `statusCode` "404" in the body, so the body value wins.
 */
function httpStatus(error: object): number | null {
  const fromBody = "statusCode" in error ? Number.parseInt(String(error.statusCode), 10) : NaN;
  if (Number.isFinite(fromBody)) return fromBody;
  return "status" in error && typeof error.status === "number" ? error.status : null;
}

/**
 * Sorts a Storage or database error. Without a status (a failed fetch or the timeout from
 * `fetchWithTimeout`) it is a network error the user can retry. A refusal by policy (403) or
 * for the file type (415) and a rule violation of the database (`saveErrorKind`) are
 * "rejected"; a refueling row that no longer exists ("gone") is rejected too.
 */
export function receiptErrorCode(error: unknown): ReceiptErrorCode {
  const status = typeof error === "object" && error !== null ? httpStatus(error) : null;
  if (status === HTTP_PAYLOAD_TOO_LARGE) return "receiptTooLarge";
  if (status === HTTP_NOT_FOUND) return "receiptNotFound";
  if (status === HTTP_FORBIDDEN || status === HTTP_UNSUPPORTED_MEDIA_TYPE) return "rejected";
  return saveErrorKind(error) === "network" ? "network" : "rejected";
}
