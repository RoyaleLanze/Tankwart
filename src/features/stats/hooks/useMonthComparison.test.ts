import { act, renderHook } from "@testing-library/react-native";
import { AppState } from "react-native";

import type { Vehicle } from "@/features/vehicles/types";

import { useMonthComparison } from "./useMonthComparison";

// One stable query result, like React Query returns while the cache does not change.
jest.mock("@/features/refuelings/hooks/useRefuelings", () => {
  const result = { data: [], isError: false, isFetching: false, refetch: jest.fn() };
  return { useRefuelings: () => result };
});

const vehicle = { id: "v1", initialOdometerKm: 0 } as Vehicle;

type StateListener = (state: string) => void;

/** Fakes the clock and captures the AppState listener that useToday registers. */
async function setup(startDate: Date) {
  jest.useFakeTimers({ now: startDate });
  const add = jest.spyOn(AppState, "addEventListener").mockReturnValue({ remove: jest.fn() });
  add.mockClear(); // the spy is shared by all tests, so drop the calls of earlier ones
  const hook = await renderHook(() => useMonthComparison(vehicle));
  const listener = add.mock.calls[0][1] as StateListener;
  const returnToApp = (date: Date) => {
    jest.setSystemTime(date);
    return act(async () => listener("active"));
  };
  return { hook, returnToApp };
}

const NOVEMBER_30 = new Date(2026, 10, 30, 22, 0);
const DECEMBER_1 = new Date(2026, 11, 1, 7, 0);

describe("useMonthComparison", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it("starts with last month and this month", async () => {
    const { hook } = await setup(NOVEMBER_30);
    expect(hook.result.current.months).toEqual({ base: "2026-10", current: "2026-11" });
  });

  it("keeps the comparison and months identity while nothing changes", async () => {
    const { hook } = await setup(NOVEMBER_30);
    const { comparison, months } = hook.result.current;

    await hook.rerender({});

    expect(hook.result.current.comparison).toBe(comparison);
    expect(hook.result.current.months).toBe(months);
  });

  it("follows a month change when the app returns to the foreground", async () => {
    const { hook, returnToApp } = await setup(NOVEMBER_30);

    await returnToApp(DECEMBER_1);

    expect(hook.result.current.months).toEqual({ base: "2026-11", current: "2026-12" });
  });

  it("keeps a moved month and lets the other one follow the date", async () => {
    const { hook, returnToApp } = await setup(NOVEMBER_30);
    await act(async () => hook.result.current.moveMonth("base", -1));

    await returnToApp(DECEMBER_1);

    expect(hook.result.current.months).toEqual({ base: "2026-09", current: "2026-12" });
  });

  it("allows moving later and clamps to the new month right after the date change", async () => {
    const { hook, returnToApp } = await setup(NOVEMBER_30);
    expect(hook.result.current.canMoveLater.current).toBe(false);

    await returnToApp(DECEMBER_1);
    await act(async () => hook.result.current.moveMonth("current", -1));
    expect(hook.result.current.canMoveLater.current).toBe(true);

    await act(async () => hook.result.current.moveMonth("current", 5));
    expect(hook.result.current.months.current).toBe("2026-12");
  });
});
