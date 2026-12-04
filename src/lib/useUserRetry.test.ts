import { act, renderHook } from "@testing-library/react-native";

import { useUserRetry } from "./useUserRetry";

function deferred() {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("useUserRetry", () => {
  it("is not retrying until retry is called", async () => {
    const { result } = await renderHook(() => useUserRetry(jest.fn()));
    expect(result.current.retrying).toBe(false);
  });

  it("starts only one refetch for two calls before the next render", async () => {
    const pending = deferred();
    const refetch = jest.fn(() => pending.promise);
    const { result } = await renderHook(() => useUserRetry(refetch));

    await act(async () => {
      void result.current.retry();
      void result.current.retry();
    });
    expect(refetch).toHaveBeenCalledTimes(1);
    expect(result.current.retrying).toBe(true);

    await act(async () => pending.resolve());
    expect(result.current.retrying).toBe(false);
  });

  it("allows a new retry once the first one is done", async () => {
    const refetch = jest.fn(() => Promise.resolve());
    const { result } = await renderHook(() => useUserRetry(refetch));

    await act(async () => result.current.retry());
    await act(async () => result.current.retry());
    expect(refetch).toHaveBeenCalledTimes(2);
  });

  it("resets retrying and passes the rejection on when the refetch rejects", async () => {
    const pending = deferred();
    const { result } = await renderHook(() => useUserRetry(() => pending.promise));

    let outcome: Promise<void> = Promise.resolve();
    await act(async () => {
      outcome = result.current.retry();
    });
    expect(result.current.retrying).toBe(true);

    pending.reject(new Error("offline"));
    await act(async () => {
      await expect(outcome).rejects.toThrow("offline");
    });
    expect(result.current.retrying).toBe(false);
  });

  it("isRunning is true right after retry() and false again once it is done", async () => {
    const pending = deferred();
    const { result } = await renderHook(() => useUserRetry(() => pending.promise));
    expect(result.current.isRunning()).toBe(false);

    await act(async () => {
      void result.current.retry();
    });
    expect(result.current.isRunning()).toBe(true);

    await act(async () => pending.resolve());
    expect(result.current.isRunning()).toBe(false);
  });

  it("does not set state after unmount", async () => {
    const pending = deferred();
    const errorSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
    const { result, unmount } = await renderHook(() => useUserRetry(() => pending.promise));

    await act(async () => {
      void result.current.retry();
    });
    await unmount();
    await act(async () => pending.resolve());

    expect(errorSpy).not.toHaveBeenCalled();
    errorSpy.mockRestore();
  });
});
