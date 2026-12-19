import { PostgrestClient } from "@supabase/postgrest-js";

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

  it("passes a fast answer through", async () => {
    const response = new Response("ok");
    global.fetch = jest.fn().mockResolvedValue(response);
    await expect(fetchWithTimeout("https://x.test", {}, TIMEOUT_MS)).resolves.toBe(response);
  });

  // The body is read after fetch resolved (functions-js), so the timer must outlive the headers.
  it("still aborts the signal after the headers came, to cover reading the body", async () => {
    const fetchMock = jest.fn().mockResolvedValue(new Response("ok"));
    global.fetch = fetchMock;
    await fetchWithTimeout("https://x.test", {}, TIMEOUT_MS);
    const signal: AbortSignal = fetchMock.mock.calls[0][1].signal;
    expect(signal.aborted).toBe(false);
    jest.advanceTimersByTime(TIMEOUT_MS);
    expect(signal.aborted).toBe(true);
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

  it.each([
    ["before the timeout", 0],
    ["after the timeout", TIMEOUT_MS],
  ])(
    "rejects with AbortError and leaves no timer when the caller aborts %s",
    async (_name, wait) => {
      global.fetch = hangingFetch();
      const caller = new AbortController();
      const result = fetchWithTimeout("https://x.test", { signal: caller.signal }, TIMEOUT_MS);
      const assertion = expect(result).rejects.toMatchObject({ name: "AbortError" });
      jest.advanceTimersByTime(wait);
      caller.abort();
      await assertion;
      expect(jest.getTimerCount()).toBe(0);
    },
  );

  it("gives parallel requests their own timers", async () => {
    const fetchMock = hangingFetch();
    global.fetch = fetchMock;
    const first = fetchWithTimeout("https://x.test/1", {}, TIMEOUT_MS);
    const firstAssertion = expect(first).rejects.toMatchObject({ name: "AbortError" });
    jest.advanceTimersByTime(TIMEOUT_MS / 2);
    void fetchWithTimeout("https://x.test/2", {}, TIMEOUT_MS).catch(() => undefined);
    jest.advanceTimersByTime(TIMEOUT_MS / 2);
    await firstAssertion;
    expect(fetchMock.mock.calls[1]?.[1]?.signal?.aborted).toBe(false);
    jest.advanceTimersByTime(TIMEOUT_MS / 2);
    expect(fetchMock.mock.calls[1]?.[1]?.signal?.aborted).toBe(true);
  });

  it("works without init", async () => {
    const response = new Response("ok");
    const fetchMock = jest.fn().mockResolvedValue(response);
    global.fetch = fetchMock;
    await expect(fetchWithTimeout("https://x.test")).resolves.toBe(response);
    expect(fetchMock.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
  });

  it("passes method, headers and body on unchanged and sets a signal", async () => {
    const fetchMock = jest.fn().mockResolvedValue(new Response("ok"));
    global.fetch = fetchMock;
    const init = { method: "POST", headers: { apikey: "k" }, body: '{"a":1}' };
    await fetchWithTimeout("https://x.test", init, TIMEOUT_MS);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://x.test",
      expect.objectContaining({ ...init, signal: expect.any(AbortSignal) }),
    );
  });

  it("turns a network error after a caller abort into AbortError", async () => {
    const caller = new AbortController();
    global.fetch = jest.fn(() => {
      caller.abort();
      return Promise.reject(new TypeError("Network request failed"));
    });
    await expect(
      fetchWithTimeout("https://x.test", { signal: caller.signal }, TIMEOUT_MS),
    ).rejects.toMatchObject({ name: "AbortError" });
  });

  // Without the AbortError name, postgrest-js would repeat a timed-out GET (1 call + 3 retries).
  it("is not repeated by postgrest-js after a timeout", async () => {
    const fetchMock = hangingFetch();
    global.fetch = fetchMock;
    const client = new PostgrestClient("https://x.test/rest/v1", {
      fetch: (input, init) => fetchWithTimeout(input, init, TIMEOUT_MS),
    });
    const query = client
      .from("refuelings")
      .select()
      .then((result) => result);
    await jest.advanceTimersByTimeAsync(TIMEOUT_MS + 60_000);
    const { error } = await query;
    expect(error).not.toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
