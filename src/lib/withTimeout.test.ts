import { withTimeout } from "./withTimeout";

const TIMEOUT_MS = 1000;

describe("withTimeout", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("resolves with null when the promise is still pending after the timeout", async () => {
    const result = withTimeout(new Promise<string>(() => {}), TIMEOUT_MS);
    jest.advanceTimersByTime(TIMEOUT_MS);
    await expect(result).resolves.toBeNull();
  });

  it("does not time out before the limit is reached", async () => {
    let settled = false;
    void withTimeout(new Promise<string>(() => {}), TIMEOUT_MS).then(() => (settled = true));
    jest.advanceTimersByTime(TIMEOUT_MS - 1);
    await Promise.resolve();
    expect(settled).toBe(false);
  });

  it("returns the value and clears the timer when the promise resolves in time", async () => {
    await expect(withTimeout(Promise.resolve("fix"), TIMEOUT_MS)).resolves.toBe("fix");
    expect(jest.getTimerCount()).toBe(0);
  });

  it("passes the rejection on and clears the timer", async () => {
    const cause = new Error("no provider");
    await expect(withTimeout(Promise.reject(cause), TIMEOUT_MS)).rejects.toBe(cause);
    expect(jest.getTimerCount()).toBe(0);
  });

  it("ignores a rejection that arrives after the timeout", async () => {
    const unhandled = jest.fn();
    process.on("unhandledRejection", unhandled);
    let rejectLate: (reason: Error) => void = () => {};
    const late = new Promise<string>((_, reject) => (rejectLate = reject));

    const result = withTimeout(late, TIMEOUT_MS);
    jest.advanceTimersByTime(TIMEOUT_MS);
    await expect(result).resolves.toBeNull();
    rejectLate(new Error("too late"));
    // Real timers: an unhandled rejection is reported after the microtask queue has drained.
    jest.useRealTimers();
    await new Promise((resolve) => setTimeout(resolve, 0));

    process.off("unhandledRejection", unhandled);
    expect(unhandled).not.toHaveBeenCalled();
  });
});
