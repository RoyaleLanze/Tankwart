import { act, renderHook } from "@testing-library/react-native";
import { AppState } from "react-native";

import { useToday } from "./useToday";

type StateListener = (state: string) => void;

/** Fakes the clock and captures the AppState listener the hook registers. */
async function setup(startDate: Date) {
  jest.useFakeTimers({ now: startDate });
  const remove = jest.fn();
  const add = jest.spyOn(AppState, "addEventListener").mockReturnValue({ remove });
  add.mockClear();
  const hook = await renderHook(() => useToday());
  const listener = add.mock.calls[0][1] as StateListener;
  return { hook, listener, remove };
}

describe("useToday", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it("starts with today's local date", async () => {
    const { hook } = await setup(new Date(2026, 10, 30, 22, 0));
    expect(hook.result.current).toBe("2026-11-30");
  });

  it("moves on to the new month when the app returns to the foreground", async () => {
    const { hook, listener } = await setup(new Date(2026, 10, 30, 22, 0));

    jest.setSystemTime(new Date(2026, 11, 1, 7, 0));
    await act(async () => listener("active"));

    expect(hook.result.current).toBe("2026-12-01");
  });

  it.each(["background", "inactive"])("keeps the date when the app goes to %s", async (state) => {
    const { hook, listener } = await setup(new Date(2026, 10, 30, 22, 0));

    jest.setSystemTime(new Date(2026, 11, 1, 7, 0));
    await act(async () => listener(state));

    expect(hook.result.current).toBe("2026-11-30");
  });

  it("removes the AppState listener on unmount", async () => {
    const { hook, remove } = await setup(new Date(2026, 10, 30, 22, 0));
    await hook.unmount();
    expect(remove).toHaveBeenCalledTimes(1);
  });
});
