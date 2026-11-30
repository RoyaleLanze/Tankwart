// Detects the return from the system settings (M9, M15). Pure: the screen passes in the view
// and the permission as the system has it now.

import type { LocationAccess } from "./locationAccess";
import type { StationsView } from "./stationsView";

/**
 * True when the screen still explains a denied permission although the user has granted it
 * since (e.g. in the system settings). The screen then offers a search on tap, never starts
 * one by itself. Other problems (location switched off, a failed permission query) are not
 * solved by the permission and stay as they are.
 */
export function isPermissionGrantedAfterDenial(
  view: StationsView,
  access: LocationAccess | undefined,
): boolean {
  if (view.kind !== "locationProblem" || view.problem !== "denied") return false;
  return access === "precise" || access === "approximate";
}
