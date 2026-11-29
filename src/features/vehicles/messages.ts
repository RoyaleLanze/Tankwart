// German texts of the vehicle feature (ADR 0014). The logic only knows codes and enum values;
// the wording lives here, on the presentation side.
import { formatKm, formatLiters } from "@/lib/format";
import { i18n } from "@/lib/i18n";

import type { VehicleEditError, VehicleEditErrorCode } from "./logic/vehicleEditRules";
import type { VehicleErrorCode } from "./logic/vehicleSchema";
import type { FuelType } from "./types";

/** Names as on the pump and in Tankerkönig (M1). */
export const FUEL_TYPE_LABELS: Record<FuelType, string> = {
  e5: "Super E5",
  e10: "Super E10",
  diesel: "Diesel",
};

const EDIT_MESSAGE_SEPARATOR = ":";
/** The limit is a whole, non-negative number (km or ml); anything else is not one of ours. */
const LIMIT_PATTERN = /^\d+$/;

// Record over the full union: a new code without a text is a type error.
const ERROR_TEXTS: Record<VehicleErrorCode, string> = {
  nameMissing: "Gib einen Namen ein.",
  fuelTypeMissing: "Wähle einen Kraftstoff.",
  odometerMissing: "Gib den Kilometerstand ein.",
  odometerInvalid: "Gib den Kilometerstand als ganze Zahl ohne Punkt ein.",
  tankCapacityMissing: "Gib das Tankvolumen ein.",
  tankCapacityInvalid: "Das Tankvolumen muss eine Zahl größer als 0 sein.",
  consumptionInvalid: "Der Verbrauch muss eine Zahl größer als 0 sein.",
  valueTooLarge: "Der Wert ist zu groß.",
};

// The edit errors (vehicleEditRules.ts) name their limit, which is formatted here.
const EDIT_ERROR_TEXTS: Record<VehicleEditErrorCode, (limit: number) => string> = {
  initialOdometerAboveRefueling: (km) =>
    i18n.t("vehicleForm.initialOdometerAboveRefueling", { km: formatKm(km) }),
  tankCapacityBelowRefueling: (ml) =>
    i18n.t("vehicleForm.tankCapacityBelowRefueling", { liters: formatLiters(ml) }),
};

/**
 * A field's error message is a code (ADR 0014). An edit error adds its limit after a colon,
 * because the field only hands the message on to `vehicleErrorText`.
 */
export function vehicleEditErrorMessage({ code, limit }: VehicleEditError): string {
  return `${code}${EDIT_MESSAGE_SEPARATOR}${limit}`;
}

// Failed requests. Without a network is the usual cause, so the text says what to check.
export const LOAD_ERROR_TEXT =
  "Deine Fahrzeuge konnten nicht geladen werden. Prüfe deine Internetverbindung und versuche es erneut.";
export const SAVE_ERROR_TEXT =
  "Das Fahrzeug konnte nicht gespeichert werden. Prüfe deine Internetverbindung und versuche es erneut.";
export const SWITCH_ERROR_TEXT =
  "Das Fahrzeug konnte nicht gewechselt werden. Prüfe deine Internetverbindung und versuche es erneut.";

export const DELETE_ERROR_TEXT =
  "Das Fahrzeug konnte nicht gelöscht werden. Prüfe deine Internetverbindung und versuche es erneut.";

/** Confirmation before deleting (M1). Says what else is lost, because it cannot be undone. */
export function deleteVehicleTitle(name: string): string {
  return `„${name}“ löschen?`;
}
export const DELETE_VEHICLE_MESSAGE =
  "Alle Betankungen dieses Fahrzeugs werden mit gelöscht. Das lässt sich nicht rückgängig machen.";

/** Edit screen of a vehicle that was deleted meanwhile, e.g. on another device. */
export const NOT_FOUND_TEXT = "Dieses Fahrzeug gibt es nicht mehr.";

/** "1 Fahrzeug", "2 Fahrzeuge" (settings, mockup 7.9). */
export function vehicleCountText(count: number): string {
  return count === 1 ? "1 Fahrzeug" : `${count} Fahrzeuge`;
}

/** Shown if a validation message is not one of our codes, so the user never sees a raw code. */
export const UNKNOWN_ERROR_TEXT = "Bitte prüfe deine Eingabe.";

function isErrorCode(message: string): message is VehicleErrorCode {
  return Object.hasOwn(ERROR_TEXTS, message);
}

function isEditErrorCode(code: string): code is VehicleEditErrorCode {
  return Object.hasOwn(EDIT_ERROR_TEXTS, code);
}

/** Text for a field error; takes the error's `message`: a code, or an edit error with its limit. */
export function vehicleErrorText(message: string): string {
  if (isErrorCode(message)) return ERROR_TEXTS[message];
  const [code = "", limit = "", ...rest] = message.split(EDIT_MESSAGE_SEPARATOR);
  if (!isEditErrorCode(code) || rest.length > 0 || !LIMIT_PATTERN.test(limit)) {
    return UNKNOWN_ERROR_TEXT;
  }
  return EDIT_ERROR_TEXTS[code](Number(limit));
}
