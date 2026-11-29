import type { ConsumptionInput } from "@/features/refuelings/logic/consumption";

import { vehicleFigures } from "./vehicleFigures";

const INITIAL_KM = 10000;

function refueling(
  id: string,
  refueledOn: string,
  odometerKm: number,
  volumeMl: number,
  extra: Partial<ConsumptionInput> = {},
): ConsumptionInput {
  return {
    id,
    refueledOn,
    odometerKm,
    volumeMl,
    isFullTank: true,
    previousMissed: false,
    ...extra,
  };
}

describe("vehicleFigures", () => {
  it("uses the initial odometer without a refueling and has no average", () => {
    expect(vehicleFigures(INITIAL_KM, [])).toEqual({
      odometerKm: INITIAL_KM,
      averageMlPer100Km: null,
    });
  });

  it("takes the odometer of the latest refueling, whatever the input order", () => {
    const list = [
      refueling("b", "2026-11-10", 10600, 40000),
      refueling("a", "2026-11-01", 10000, 40000),
    ];
    expect(vehicleFigures(INITIAL_KM, list).odometerKm).toBe(10600);
  });

  it("orders refuelings of the same day by odometer", () => {
    const list = [
      refueling("a", "2026-11-10", 10700, 10000, { isFullTank: false }),
      refueling("b", "2026-11-10", 10500, 40000),
    ];
    expect(vehicleFigures(INITIAL_KM, list).odometerKm).toBe(10700);
  });

  it("has no average with a single full refueling", () => {
    const figures = vehicleFigures(INITIAL_KM, [refueling("a", "2026-11-01", 10500, 40000)]);
    expect(figures).toEqual({ odometerKm: 10500, averageMlPer100Km: null });
  });

  it("averages over all counted intervals, weighted by distance", () => {
    const list = [
      refueling("a", "2026-11-01", 10000, 40000),
      refueling("b", "2026-11-10", 10500, 30000), // 6,0 L/100 km
      refueling("c", "2026-11-20", 11500, 70000), // 7,0 L/100 km
    ];
    // 100 L over 1500 km
    expect(vehicleFigures(INITIAL_KM, list).averageMlPer100Km).toBe(6667);
  });

  it("has no average if every interval has a missed refueling", () => {
    const list = [
      refueling("a", "2026-11-01", 10000, 40000),
      refueling("b", "2026-11-10", 10500, 30000, { previousMissed: true }),
    ];
    expect(vehicleFigures(INITIAL_KM, list).averageMlPer100Km).toBeNull();
  });
});
