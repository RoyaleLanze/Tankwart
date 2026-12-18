// What a save attempt means for the form: whether to leave, and which error to show where.
import { formFieldOf } from "./formSchema";
import type { RefuelingFormValues } from "./formValues";
import {
  type SaveErrorKind,
  type SaveFieldError,
  saveErrorKind,
  saveFieldError,
} from "./saveError";
import type { SendErrorCode } from "./sendError";

/** How one save attempt ended; the form turns it into what the user sees. */
export type SaveOutcome =
  | { status: "saved" }
  // Offline: handed over to be sent once the device is online (ADR 0023), not stored yet.
  | { status: "queued" }
  | { status: "fieldError"; error: SaveFieldError }
  // An earlier attempt saved other values; the user edits that refueling in the list.
  | { status: "differs"; message: string }
  | { status: "failed"; message: string };

/** True if the row exists in the database. "differs" counts: the row is there, only older. */
export function isRowStored(outcome: SaveOutcome): boolean {
  return outcome.status === "saved" || outcome.status === "differs";
}

/**
 * True if the draft of the form is done: the row is stored, or the refueling waits in the queue
 * to be sent (ADR 0023). Either way the data is taken over, so the draft must not come back.
 */
export function endsDraft(outcome: SaveOutcome): boolean {
  return isRowStored(outcome) || outcome.status === "queued";
}

/**
 * The outcome for an error thrown while saving: a field error where the database checks a rule
 * the form also checks, otherwise a text for the kind of failure. The wording is passed in, so
 * the logic stays free of texts.
 */
export function failedOutcome(
  error: unknown,
  textOf: (kind: SaveErrorKind) => string,
): SaveOutcome {
  const fieldError = saveFieldError(error);
  if (fieldError) return { status: "fieldError", error: fieldError };
  return { status: "failed", message: textOf(saveErrorKind(error)) };
}

/** Why a send from the form failed: a save error kind, or a session that no longer fits. */
export type SendFailureKind = SaveErrorKind | "foreignUser" | "sessionExpired";

// Every send error code has an entry, so a new code is a type error here until it is placed.
// The duplicate day is shown at its field instead (failedSendOutcome); differs only comes from the
// queue and counts as rejected here. A rate limit while renewing makes supabase-js remove the
// session, so the form asks to sign in again, as for an expired one.
const FAILURE_KIND_OF_CODE: Record<
  Exclude<SendErrorCode, "odometerDuplicateSameDay">,
  SendFailureKind
> = {
  network: "network",
  rejected: "rejected",
  gone: "gone",
  foreignUser: "foreignUser",
  sessionExpired: "sessionExpired",
  rateLimited: "sessionExpired",
  differs: "rejected",
};

/**
 * The outcome for a failed send of a new refueling (see sendError.ts). `code` is null for an
 * error that is no send error. foreignUser and sessionExpired mean the form's session has ended
 * or could not be renewed meanwhile: trying again cannot work, so they get their own texts
 * (sign in again). differs only comes from the queue and counts as rejected here.
 */
export function failedSendOutcome(
  code: SendErrorCode | null,
  textOf: (kind: SendFailureKind) => string,
): SaveOutcome {
  if (code === "odometerDuplicateSameDay") {
    return { status: "fieldError", error: { field: "odometerKm", code } };
  }
  const kind = code === null ? "rejected" : FAILURE_KIND_OF_CODE[code];
  return { status: "failed", message: textOf(kind) };
}

/** An error to put on the form: at one field (with focus) or on "root", above the button. */
export type FormError = {
  name: keyof RefuelingFormValues | "root";
  message: string;
  shouldFocus: boolean;
};

/** A save that closes the form: stored, or queued to be sent once online (ADR 0023). */
export type SavedAs = "saved" | "queued";

export type SaveFormState = {
  /** How the refueling was taken, so the caller can leave and say so; null if the form stays. */
  savedAs: SavedAs | null;
  /** Null if there is nothing to show. */
  error: FormError | null;
};

/**
 * The form state after a save attempt. The form keeps every value, so the user can try again
 * without typing anything (M15).
 */
export function formStateOf(outcome: SaveOutcome): SaveFormState {
  switch (outcome.status) {
    case "saved":
    case "queued":
      return { savedAs: outcome.status, error: null };
    case "fieldError":
      return {
        savedAs: null,
        error: {
          name: formFieldOf(outcome.error.field),
          message: outcome.error.code,
          shouldFocus: true,
        },
      };
    case "failed":
    case "differs":
      return {
        savedAs: null,
        error: { name: "root", message: outcome.message, shouldFocus: false },
      };
  }
}
