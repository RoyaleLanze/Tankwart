// Texts for the refueling validation codes (ADR 0014, 0016). The logic only knows codes; they
// map to i18n keys here, and limits are formatted here, on the presentation side.
import { formatDate, formatEuro, formatKm } from "@/lib/format";
import { i18n, translate, type TextKey } from "@/lib/i18n";
import { TENTH_CENTS_PER_CENT } from "@/lib/units";

import { decodeOdometerMessage } from "./logic/odometerMessage";
import type { ReceiptErrorCode } from "./logic/receiptError";
import type { SaveErrorKind } from "./logic/saveError";
import type { SendFailureKind } from "./logic/saveOutcome";
import type { SendErrorCode } from "./logic/sendError";
import {
  DISTANCE_WARNING_KM,
  MAX_PRICE_PER_LITER_TENTH_CENTS,
  MIN_PRICE_PER_LITER_TENTH_CENTS,
  type RefuelingErrorCode,
  type RefuelingWarningCode,
} from "./logic/rules";

// Record over the full union: a new code without a key is a type error.
const ERROR_KEYS: Record<RefuelingErrorCode, TextKey> = {
  dateInvalid: "refuelings.errors.dateInvalid",
  dateInFuture: "refuelings.errors.dateInFuture",
  volumeMissing: "refuelings.errors.volumeMissing",
  volumeNotPositive: "refuelings.errors.volumeNotPositive",
  volumeAboveTank: "refuelings.errors.volumeAboveTank",
  priceMissing: "refuelings.errors.priceMissing",
  priceOutOfRange: "refuelings.errors.priceOutOfRange",
  totalMissing: "refuelings.errors.totalMissing",
  totalNotPositive: "refuelings.errors.totalNotPositive",
  odometerMissing: "refuelings.errors.odometerMissing",
  stationMissing: "refuelings.errors.stationMissing",
  valueTooLarge: "refuelings.errors.valueTooLarge",
  odometerBelowInitial: "refuelings.errors.odometerBelowInitial",
  odometerNotAbovePrevious: "refuelings.errors.odometerNotAbovePrevious",
  odometerNotBelowNext: "refuelings.errors.odometerNotBelowNext",
  odometerDuplicateSameDay: "refuelings.errors.odometerDuplicateSameDay",
  computedAmountInvalid: "refuelings.errors.computedAmountInvalid",
  amountsMissing: "refuelings.errors.amountsMissing",
};

const WARNING_KEYS: Record<RefuelingWarningCode, TextKey> = {
  distanceUnusuallyLarge: "refuelingForm.distanceWarning",
};

// Failed requests. Without a network is the usual cause, so the text says what to check.
// Built once at load in the start language; a language change needs a restart (ADR 0016).
export const LOAD_ERROR_TEXT = i18n.t("refuelings.loadError");
export const SAVE_ERROR_TEXT = i18n.t("refuelings.saveError");
// The server was reached but said no, so a network hint would mislead.
export const SAVE_REJECTED_TEXT = i18n.t("refuelings.saveRejected");

/** Shown if a validation message is not one of our codes, so the user never sees a raw code. */
export const UNKNOWN_ERROR_TEXT = i18n.t("refuelings.errors.unknown");

function isErrorCode(message: string): message is RefuelingErrorCode {
  return Object.hasOwn(ERROR_KEYS, message);
}

const NEIGHBOUR_CODES = new Set<string>(["odometerNotAbovePrevious", "odometerNotBelowNext"]);

/** Neighbour error text: both bounds give one text, one bound the matching side. */
function neighbourText(minKm: number | undefined, maxKm: number | undefined): string {
  const key =
    minKm !== undefined && maxKm !== undefined
      ? "refuelings.errors.odometerBetween"
      : minKm !== undefined
        ? "refuelings.errors.odometerAbovePrevious"
        : "refuelings.errors.odometerBelowNext";
  return translate(key, {
    ...(minKm !== undefined && { min: formatKm(minKm) }),
    ...(maxKm !== undefined && { max: formatKm(maxKm) }),
  });
}

/** Text for a schema issue; takes the issue's `message`: a code, a neighbour error with bounds. */
export function refuelingErrorText(message: string): string {
  const { code, minKm, maxKm } = decodeOdometerMessage(message);
  if (!isErrorCode(code)) return UNKNOWN_ERROR_TEXT;
  const hasBounds = minKm !== undefined || maxKm !== undefined;
  if (NEIGHBOUR_CODES.has(code) && hasBounds) return neighbourText(minKm, maxKm);
  // Limits are formatted per call. Module constants in this file are built at load in the start
  // language; a language change needs a restart (ADR 0016).
  return translate(ERROR_KEYS[code], {
    min: formatEuro(MIN_PRICE_PER_LITER_TENTH_CENTS / TENTH_CENTS_PER_CENT),
    max: formatEuro(MAX_PRICE_PER_LITER_TENTH_CENTS / TENTH_CENTS_PER_CENT),
  });
}

/** Text for a failed save; a field error (saveFieldError) is shown at its field instead. */
export function saveErrorText(kind: SaveErrorKind): string {
  switch (kind) {
    case "rejected":
      return SAVE_REJECTED_TEXT;
    case "gone":
      return i18n.t("refuelingForm.notFound");
    case "network":
      return SAVE_ERROR_TEXT;
  }
}

/** Text for a failed send from the open form; the sign-in cases need a new sign-in, not a retry. */
export function sendFailureText(kind: SendFailureKind): string {
  switch (kind) {
    case "sessionExpired":
      return i18n.t("refuelings.sendSessionExpired");
    case "foreignUser":
      return i18n.t("refuelings.sendForeignUser");
    case "network":
    case "rejected":
    case "gone":
      return saveErrorText(kind);
  }
}

/**
 * Why a refueling recorded offline could not be sent (ADR 0023), from its stored code; null if
 * the reason is unknown. "foreignUser" leaves the queue at once and never shows.
 */
export function syncErrorText(code: SendErrorCode | null): string {
  switch (code) {
    case "odometerDuplicateSameDay":
      return refuelingErrorText(code);
    case "network":
    case "gone":
    case "rejected":
      return saveErrorText(code);
    case "sessionExpired":
      return i18n.t("refuelings.sync.sessionExpired");
    case "differs":
      return i18n.t("refuelings.sync.differs");
    // foreignUser leaves the queue at once and never shows (see above), so the general text
    // is right here, not the sign-in text of sendFailureText.
    default:
      return i18n.t("refuelings.sync.unknownError");
  }
}

export function refuelingWarningText(code: RefuelingWarningCode): string {
  return translate(WARNING_KEYS[code], { distance: formatKm(DISTANCE_WARNING_KM) });
}

/** Text for a receipt photo that could not be uploaded or removed after the refueling was saved. */
export function receiptErrorText(action: "upload" | "remove", code: ReceiptErrorCode): string {
  const kind = code === "network" || code === "receiptTooLarge" ? code : "rejected";
  if (action === "remove") {
    return i18n.t(
      kind === "network" ? "receipt.removeFailedNetwork" : "receipt.removeFailedRejected",
    );
  }
  const keys = {
    network: "receipt.uploadFailedNetwork",
    receiptTooLarge: "receipt.uploadFailedTooLarge",
    rejected: "receipt.uploadFailedRejected",
  } as const;
  return i18n.t(keys[kind]);
}

/** The refueling a delete dialog is about. */
export type DeleteSubject = { stationName: string; refueledOn: string };

/** "„Aral“ vom 27. November 2026 löschen?"; without a station name the generic question. */
export function deleteRefuelingTitle(subject: DeleteSubject): string {
  const station = subject.stationName.trim();
  if (!station) return i18n.t("refuelingForm.deleteTitle");
  return i18n.t("refuelingForm.deleteTitleNamed", {
    station,
    date: formatDate(subject.refueledOn),
  });
}
