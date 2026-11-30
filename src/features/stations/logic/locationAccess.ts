// What the settings show about the location permission. Pure: api/location.ts passes in the
// answer of the system, without asking the user.

import type { LocationPermission } from "./locationResult";

/** `undetermined`: the app has never asked (or Android forgot the answer). */
export type PermissionState = "granted" | "denied" | "undetermined";

export type LocationAccess = "precise" | "approximate" | "denied" | "undetermined";

export type PermissionSnapshot = Pick<LocationPermission, "androidAccuracy"> & {
  state: PermissionState;
};

/** Only an explicit "coarse" is approximate, same rule as `toLocationResult`. */
export function toLocationAccess({ state, androidAccuracy }: PermissionSnapshot): LocationAccess {
  if (state === "undetermined") return "undetermined";
  if (state === "denied") return "denied";
  return androidAccuracy === "coarse" ? "approximate" : "precise";
}
