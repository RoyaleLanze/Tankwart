/**
 * Resolves with null if `promise` has not settled after `ms`. A rejection of `promise` before
 * the timeout is passed on unchanged. The abandoned promise keeps running in the background
 * (it cannot be cancelled) and its late result or error is ignored: `Promise.race` subscribes
 * to both promises, so a late rejection is not reported as unhandled.
 */
export function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
