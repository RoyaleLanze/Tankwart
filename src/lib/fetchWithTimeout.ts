/**
 * Longest wait for the answer of one request (#138). Without a limit, a connection that is up
 * but silent leaves the screen loading forever. 30 s covers a compressed photo (about 1 MB,
 * ~16 s at 0.5 Mbit/s) and the price function (a few seconds, it calls Tankerkönig), but still
 * ends in the error state within half a minute.
 */
export const REQUEST_TIMEOUT_MS = 30_000;

/**
 * Whatever aborts a request in React Native rejects with a plain `Error` ("Fetch request has been
 * canceled"). postgrest-js only skips its three GET retries for an error named `AbortError`, so
 * without this the timeout would be repeated four times. auth-js and functions-js treat every
 * rejection as a network error, so the name does not matter to them.
 */
function abortError(): Error {
  const error = new Error("Request timed out or was aborted");
  error.name = "AbortError";
  return error;
}

/**
 * `fetch` that aborts after `timeoutMs`. The abort ends in the normal error state: auth-js reports
 * it as AuthRetryableFetchError (a network error, nobody is signed out). A signal passed by the
 * caller keeps working: either one aborts the request. The timer covers the whole request, also
 * reading the body: functions-js reads it (`response.json()`) only after `fetch` resolved, and a
 * streaming fetch resolves at the headers. So after a successful `fetch` the timer is not
 * cleared; it fires once, harmlessly (nothing is left to abort), and releases the caller's
 * signal listener. Only a failed `fetch` cleans up at once.
 */
export async function fetchWithTimeout(
  input: RequestInfo | URL,
  init?: RequestInit,
  timeoutMs: number = REQUEST_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const callerSignal = init?.signal;
  const abortFromCaller = () => controller.abort();
  const timer = setTimeout(abortFromCaller, timeoutMs);
  const cleanUp = () => {
    clearTimeout(timer);
    callerSignal?.removeEventListener("abort", abortFromCaller);
  };
  controller.signal.addEventListener("abort", cleanUp, { once: true });
  if (callerSignal?.aborted) abortFromCaller();
  callerSignal?.addEventListener("abort", abortFromCaller);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } catch (error) {
    cleanUp();
    throw controller.signal.aborted ? abortError() : error;
  }
}
