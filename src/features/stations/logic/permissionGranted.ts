// Detects the return from the system settings (M9, M15). Pure: the screen passes in the view
// and the permission as the system has it now.

import type { LocationAccess } from "./locationAccess";
import type { StationsView } from "./stationsView";

/**
 * Replaces the "denied" explanation by "permission granted" once the user has granted the
 * permission since (e.g. in the system settings). That view offers the search on tap, the
 * search never starts by itself. Other problems (location switched off, a failed permission
 * query) are not solved by the permission, all other views are not affected.
 */
export function withGrantedPermission(
  view: StationsView,
  access: LocationAccess | undefined,
): StationsView {
  const granted = access === "precise" || access === "approximate";
  if (granted && view.kind === "locationProblem" && view.problem === "denied") {
    return { kind: "permissionGranted" };
  }
  return view;
}
