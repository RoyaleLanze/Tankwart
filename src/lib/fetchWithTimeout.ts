/**
 * Longest wait for the answer of one request (#138). Without a limit, a connection that is up
 * but silent leaves the screen loading forever. 30 s covers a compressed photo (about 1 MB,
 * ~16 s at 0.5 Mbit/s) and the price function (a few seconds, it calls Tankerkönig), but still
 * ends in the error state within half a minute.
 */
export const REQUEST_TIMEOUT_MS = 30_000;

/**
 * `fetch` that aborts after `timeoutMs`. The abort rejects like any network failure, so
 * supabase-js reports it as an ordinary error (auth-js as AuthRetryableFetchError). A signal
 * passed by the caller keeps working: either one aborts the request. The timer only covers the
 * wait for the response headers; it is cleared as soon as `fetch` settles.
 */
export async function fetchWithTimeout(
  input: RequestInfo | URL,
  init?: RequestInit,
  timeoutMs: number = REQUEST_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const callerSignal = init?.signal;
  const abortFromCaller = () => controller.abort(callerSignal?.reason);
  if (callerSignal?.aborted) abortFromCaller();
  callerSignal?.addEventListener("abort", abortFromCaller);
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
    callerSignal?.removeEventListener("abort", abortFromCaller);
  }
}
