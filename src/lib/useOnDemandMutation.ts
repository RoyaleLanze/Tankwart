import { useMutation } from "@tanstack/react-query";
import { useRef } from "react";

/**
 * Runs `action` only when `run()` is called (a button or a submit), never on mount. For actions
 * that never fail (errors are part of the result) and have no cache, e.g. locating the device or
 * the place search. A mutation, not a query: it has a loading state (`isPending`) and `data`
 * is the last result. A second `run()` while one is running is ignored.
 */
export function useOnDemandMutation<TVariables, TResult>(
  action: (variables: TVariables) => Promise<TResult>,
) {
  // A ref, not isPending: the state only updates on the next render, so two quick taps would both pass.
  const running = useRef(false);
  const { mutate, isPending, data } = useMutation({
    mutationFn: action,
    // The action needs no internet by itself. By default a mutation would wait until the device is online.
    networkMode: "always",
    onSettled: () => {
      running.current = false;
    },
  });
  return {
    run: (variables: TVariables) => {
      if (running.current) return;
      running.current = true;
      mutate(variables);
    },
    isPending,
    data,
  };
}
