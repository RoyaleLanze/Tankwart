import { fetchWithTimeout } from "./fetchWithTimeout";

const TIMEOUT_MS = 1000;

/** A fetch that never answers and rejects like React Native's (plain Error) when its signal aborts. */
function hangingFetch() {
  return jest.fn(
    (_input: RequestInfo | URL, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        const abort = () => reject(new Error("fetch failed: Fetch request has been canceled"));
        if (init?.signal?.aborted) abort();
        init?.signal?.addEventListener("abort", abort);
      }),
  );
}

describe("fetchWithTimeout", () => {
  const realFetch = global.fetch;
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => {
    jest.useRealTimers();
    global.fetch = realFetch;
  });

  it("aborts the request after the timeout", async () => {
    global.fetch = hangingFetch();
    const result = fetchWithTimeout("https://x.test", {}, TIMEOUT_MS);
    const assertion = expect(result).rejects.toMatchObject({ name: "AbortError" });
    jest.advanceTimersByTime(TIMEOUT_MS);
    await assertion;
  });

  it("does not abort before the timeout", async () => {
    const fetchMock = hangingFetch();
    global.fetch = fetchMock;
    void fetchWithTimeout("https://x.test", {}, TIMEOUT_MS).catch(() => undefined);
    jest.advanceTimersByTime(TIMEOUT_MS - 1);
    const signal = fetchMock.mock.calls[0]?.[1]?.signal;
    expect(signal?.aborted).toBe(false);
  });

  it("keeps the error of a failed request that was not aborted", async () => {
    global.fetch = jest.fn().mockRejectedValue(new TypeError("Network request failed"));
    await expect(fetchWithTimeout("https://x.test", {}, TIMEOUT_MS)).rejects.toThrow(
      "Network request failed",
    );
  });

  it("passes a fast answer through and clears the timer", async () => {
    const response = new Response("ok");
    global.fetch = jest.fn().mockResolvedValue(response);
    await expect(fetchWithTimeout("https://x.test", {}, TIMEOUT_MS)).resolves.toBe(response);
    expect(jest.getTimerCount()).toBe(0);
  });

  it("clears the timer when fetch fails", async () => {
    global.fetch = jest.fn().mockRejectedValue(new TypeError("Network request failed"));
    await expect(fetchWithTimeout("https://x.test", {}, TIMEOUT_MS)).rejects.toThrow(TypeError);
    expect(jest.getTimerCount()).toBe(0);
  });

  it("still aborts when the caller aborts", async () => {
    global.fetch = hangingFetch();
    const caller = new AbortController();
    const result = fetchWithTimeout("https://x.test", { signal: caller.signal }, TIMEOUT_MS);
    const assertion = expect(result).rejects.toMatchObject({ name: "AbortError" });
    caller.abort();
    await assertion;
  });

  it("aborts at once if the caller's signal is already aborted", async () => {
    global.fetch = hangingFetch();
    const caller = new AbortController();
    caller.abort();
    await expect(
      fetchWithTimeout("https://x.test", { signal: caller.signal }, TIMEOUT_MS),
    ).rejects.toMatchObject({ name: "AbortError" });
  });
});
