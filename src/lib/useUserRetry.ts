import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Wraps a refetch for a "Retry" button: `retrying` is true only while a refetch the USER
 * started is pending, not during background refetches (`isFetching` would also be true for
 * those and disable the button or repeat the screen reader announcement).
 * The ref makes a second `retry()` before the next render a no-op: state would still say
 * `false` then, and a refetch with `cancelRefetch` would start a second request.
 * `isRunning` is the same check for other code that must not start a request in parallel (it
 * reads the ref, so it is never stale in a closure).
 * TanStack's `refetch()` resolves with an error result instead of rejecting; a rejection means
 * a programming error (e.g. `skipToken`) and is not caught here: callers fire with `void`, so
 * it shows up as an unhandled rejection instead of vanishing.
 */
export function useUserRetry(refetch: () => Promise<unknown>) {
  const running = useRef(false);
  const mounted = useRef(true);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const retry = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    setRetrying(true);
    try {
      await refetch();
    } finally {
      running.current = false;
      if (mounted.current) setRetrying(false);
    }
  }, [refetch]);

  const isRunning = useCallback(() => running.current, []);

  return { retry, retrying, isRunning };
}
