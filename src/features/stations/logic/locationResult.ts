// Outcome of "where am I?" as a small union, so the UI only switches over `kind`. Pure: the
// device calls live in api/location.ts, which passes in what it got.

import type { Coordinates } from "../types";

/** The part of the permission answer we need. `androidAccuracy` is the precision the user chose. */
export type LocationPermission = {
  granted: boolean;
  canAskAgain: boolean;
  androidAccuracy: "fine" | "coarse" | "none" | undefined;
};

/**
 * `permissionError`: asking for the permission itself failed (not the same as the user saying
 * no). Only api/location.ts produces it, `toLocationResult` has no input for it.
 */
export type LocationResult =
  | { kind: "located"; position: Coordinates; approximate: boolean }
  | { kind: "denied"; canAskAgain: boolean }
  | { kind: "unavailable" }
  | { kind: "permissionError" };

/**
 * Permission and fix to a result. Not granted is `denied`, whatever the fix. Granted but no fix
 * (services off, timeout, error) is `unavailable`. Only an explicit "coarse" counts as approximate:
 * without the information (undefined) the position is treated as precise.
 */
export function toLocationResult(
  permission: LocationPermission,
  fix: { latitude: number; longitude: number } | null,
): LocationResult {
  if (!permission.granted) return { kind: "denied", canAskAgain: permission.canAskAgain };
  if (!fix) return { kind: "unavailable" };
  return {
    kind: "located",
    position: { lat: fix.latitude, lng: fix.longitude },
    approximate: permission.androidAccuracy === "coarse",
  };
}
