import { useMutation } from "@tanstack/react-query";
import { useRef } from "react";

import { locateDevice } from "../api/location";
import type { LocationResult } from "../logic/locationResult";

/**
 * Locates the device on demand: `locate()` is meant for a button and never runs on mount
 * (the prices may only be requested on a user action, M9; locating is its first step).
 * `result` is the last outcome, switch over its `kind`. It never fails, errors become
 * `unavailable` or `permissionError`. A mutation, not a query: it is an action with a loading
 * state and has no cache. A second call while one is running is ignored.
 */
export function useCurrentPosition() {
  // A ref, not isPending: the state only updates on the next render, so two quick taps would both pass.
  const running = useRef(false);
  const { mutate, mutateAsync, isPending, data } = useMutation({
    mutationFn: locateDevice,
    // Locating needs no internet. By default a mutation would wait until the device is online.
    networkMode: "always",
    onSettled: () => {
      running.current = false;
    },
  });
  return {
    locate: () => {
      if (running.current) return;
      running.current = true;
      mutate();
    },
    /** Like `locate`, but resolves with the outcome (undefined if a locate was already running). */
    locateAsync: async (): Promise<LocationResult | undefined> => {
      if (running.current) return undefined;
      running.current = true;
      return mutateAsync();
    },
    isLocating: isPending,
    result: data,
  };
}
