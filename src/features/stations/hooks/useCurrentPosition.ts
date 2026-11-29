import { useMutation } from "@tanstack/react-query";

import { locateDevice } from "../api/location";

/**
 * Locates the device on demand: `locate()` is meant for a button and never runs on mount
 * (the prices may only be requested on a user action, M9; locating is its first step).
 * `result` is the last outcome, switch over its `kind`. It never fails, errors become
 * `unavailable`. A mutation, not a query: it is an action with a loading state and has no cache.
 */
export function useCurrentPosition() {
  const { mutate, isPending, data } = useMutation({
    mutationFn: locateDevice,
    // Locating needs no internet. By default a mutation would wait until the device is online.
    networkMode: "always",
  });
  return {
    locate: () => {
      if (!isPending) mutate();
    },
    isLocating: isPending,
    result: data,
  };
}
