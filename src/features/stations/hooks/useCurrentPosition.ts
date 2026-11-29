import { useMutation } from "@tanstack/react-query";
import { useRef } from "react";

import { locateDevice } from "../api/location";
import { createLocateGuard } from "../logic/locateGuard";

/**
 * Locates the device on demand: `locate()` is meant for a button and never runs on mount
 * (the prices may only be requested on a user action, M9; locating is its first step).
 * `result` is the last outcome, switch over its `kind`. It never fails, errors become
 * `unavailable` or `permissionError`. A mutation, not a query: it is an action with a loading
 * state and has no cache. A second call while one is running is ignored.
 */
export function useCurrentPosition() {
  const guard = useRef(createLocateGuard());
  const { mutate, isPending, data } = useMutation({
    mutationFn: locateDevice,
    // Locating needs no internet. By default a mutation would wait until the device is online.
    networkMode: "always",
    onSettled: () => guard.current.finish(),
  });
  return {
    locate: () => {
      if (guard.current.tryStart()) mutate();
    },
    isLocating: isPending,
    result: data,
  };
}
