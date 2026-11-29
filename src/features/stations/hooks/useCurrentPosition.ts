import { useOnDemandMutation } from "@/lib/useOnDemandMutation";

import { locateDevice } from "../api/location";
import type { LocationResult } from "../logic/locationResult";

/**
 * Locates the device on demand: `locate()` is meant for a button and never runs on mount
 * (the prices may only be requested on a user action, M9; locating is its first step).
 * `result` is the last outcome, switch over its `kind`. It never fails, errors become
 * `unavailable` or `permissionError`. Locating needs no internet, see useOnDemandMutation.
 */
export function useCurrentPosition() {
  const { run, isPending, data } = useOnDemandMutation<void, LocationResult>(locateDevice);
  return { locate: () => run(), isLocating: isPending, result: data };
}
