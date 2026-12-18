import { renderHook } from "@testing-library/react-native";

import type { Refueling } from "@/features/refuelings/types";
import type { Vehicle } from "@/features/vehicles/types";

import { refueling } from "../__fixtures__/statsFixture";
import { useHomeOverview } from "./useHomeOverview";

const TODAY = new Date(2026, 11, 3, 12, 0);
const vehicle = { id: "v1", initialOdometerKm: 9_000, tankCapacityMl: 50_000 } as Vehicle;

let mockList: Refueling[] = [];
jest.mock("@/features/refuelings/hooks/useRefuelings", () => ({
  useRefuelings: () => ({ data: mockList, isError: false, isFetching: false, refetch: jest.fn() }),
}));

/** Two full tanks, the second closes a 625 km interval with 40 L: 6.4 L/100 km. */
function twoFullTanks(firstDate: string, secondDate: string): Refueling[] {
  return [
    refueling({ refueledOn: firstDate, odometerKm: 10_000 }),
    refueling({ refueledOn: secondDate, odometerKm: 10_625 }),
  ] as Refueling[];
}

describe("useHomeOverview range", () => {
  beforeEach(() => jest.useFakeTimers({ now: TODAY }));
  afterEach(() => jest.useRealTimers());

  it("derives the range from the average consumption of the overview", async () => {
    mockList = twoFullTanks("2026-11-01", "2026-11-20");
    const { result } = await renderHook(() => useHomeOverview(vehicle));
    expect(result.current.overview?.averageConsumptionMlPer100Km).toBe(6_400);
    expect(result.current.rangeKm).toBe(780);
  });

  it("has no range when the refuelings are older than 12 months", async () => {
    mockList = twoFullTanks("2025-10-01", "2025-10-20");
    const { result } = await renderHook(() => useHomeOverview(vehicle));
    expect(result.current.rangeKm).toBeNull();
  });

  it("compares the average with the manufacturer figure of the vehicle", async () => {
    mockList = twoFullTanks("2026-11-01", "2026-11-20");
    const withFigure = { ...vehicle, manufacturerConsumptionMlPer100Km: 5_800 } as Vehicle;
    const { result } = await renderHook(() => useHomeOverview(withFigure));
    expect(result.current.manufacturerComparison).toEqual({ kind: "above", differenceMl: 600 });
  });

  it("has no comparison without a manufacturer figure", async () => {
    mockList = twoFullTanks("2026-11-01", "2026-11-20");
    const withoutFigure = { ...vehicle, manufacturerConsumptionMlPer100Km: null } as Vehicle;
    const { result } = await renderHook(() => useHomeOverview(withoutFigure));
    expect(result.current.manufacturerComparison).toBeNull();
  });

  it("has no comparison with a manufacturer figure but without an average", async () => {
    mockList = twoFullTanks("2025-10-01", "2025-10-20");
    const withFigure = { ...vehicle, manufacturerConsumptionMlPer100Km: 5_800 } as Vehicle;
    const { result } = await renderHook(() => useHomeOverview(withFigure));
    expect(result.current.overview?.averageConsumptionMlPer100Km).toBeNull();
    expect(result.current.manufacturerComparison).toBeNull();
  });

  it("compares again when the manufacturer figure changes", async () => {
    mockList = twoFullTanks("2026-11-01", "2026-11-20");
    const { result, rerender } = await renderHook(
      (figure: number | null) =>
        useHomeOverview({ ...vehicle, manufacturerConsumptionMlPer100Km: figure } as Vehicle),
      { initialProps: 5_800 as number | null },
    );
    expect(result.current.manufacturerComparison).toEqual({ kind: "above", differenceMl: 600 });

    await rerender(7_000);
    expect(result.current.manufacturerComparison).toEqual({ kind: "below", differenceMl: 600 });

    await rerender(null);
    expect(result.current.manufacturerComparison).toBeNull();
  });
});
