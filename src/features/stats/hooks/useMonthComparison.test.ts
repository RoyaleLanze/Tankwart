import { act, renderHook } from "@testing-library/react-native";
import { AppState } from "react-native";

import type { Vehicle } from "@/features/vehicles/types";

import { useMonthComparison } from "./useMonthComparison";

jest.mock("@/features/refuelings/hooks/useRefuelings", () => ({
  useRefuelings: () => ({ data: [], isError: false, isFetching: false, refetch: jest.fn() }),
}));

const vehicle = { id: "v1", initialOdometerKm: 0 } as Vehicle;

type StateListener = (state: string) => void;

/** Fakes the clock and captures the AppState listener that useToday registers. */
async function setup(startDate: Date) {
  jest.useFakeTimers({ now: startDate });
  const add = jest.spyOn(AppState, "addEventListener").mockReturnValue({ remove: jest.fn() });
  add.mockClear();
  const hook = await renderHook(() => useMonthComparison(vehicle));
  return { hook, listener: add.mock.calls[0][1] as StateListener };
}

describe("useMonthComparison", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it("starts with last month and this month", async () => {
    const { hook } = await setup(new Date(2026, 10, 30, 22, 0));
    expect(hook.result.current.months).toEqual({ base: "2026-10", current: "2026-11" });
  });

  it("follows a month change when the app returns to the foreground", async () => {
    const { hook, listener } = await setup(new Date(2026, 10, 30, 22, 0));

    jest.setSystemTime(new Date(2026, 11, 1, 7, 0));
    await act(async () => listener("active"));

    expect(hook.result.current.months).toEqual({ base: "2026-11", current: "2026-12" });
  });

  it("keeps a month the user moved when the date changes", async () => {
    const { hook, listener } = await setup(new Date(2026, 10, 30, 22, 0));
    await act(async () => hook.result.current.moveMonth("base", -1));

    jest.setSystemTime(new Date(2026, 11, 1, 7, 0));
    await act(async () => listener("active"));

    expect(hook.result.current.months).toEqual({ base: "2026-09", current: "2026-11" });
    expect(hook.result.current.canMoveLater.current).toBe(true);
  });
});
