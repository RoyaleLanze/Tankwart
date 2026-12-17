/**
 * A failed `delete-account` call as a code; messages.ts has the text (ADR 0014, 0025).
 * `network` if the request did not reach the function, `unknown` for any other answer
 * (e.g. a gateway error page).
 */
export type DeleteAccountErrorCode = "unauthorized" | "deleteFailed" | "network" | "unknown";

/** Error codes in the body `{ error: code }` of the function, mapped to the app's codes. */
const CODES_BY_BODY_CODE = new Map<string, DeleteAccountErrorCode>([
  ["unauthorized", "unauthorized"],
  ["delete_failed", "deleteFailed"],
]);

/** Reads the code from an error body of the function; `unknown` if it is not one of ours. */
export function deleteAccountErrorCode(body: unknown): DeleteAccountErrorCode {
  if (typeof body !== "object" || body === null || !("error" in body)) return "unknown";
  return typeof body.error === "string"
    ? (CODES_BY_BODY_CODE.get(body.error) ?? "unknown")
    : "unknown";
}
