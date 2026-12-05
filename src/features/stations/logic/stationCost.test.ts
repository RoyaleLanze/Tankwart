import type { ConsumptionInput } from "@/features/refuelings/logic/consumption";

import { detourConsumption, detourMl, stationCost } from "./stationCost";

function fullRefueling(id: string, odometerKm: number, volumeMl: number): ConsumptionInput {
  return {
    id,
    refueledOn: `2026-11-0${id}`,
    odometerKm,
    volumeMl,
    isFullTank: true,
    previousMissed: false,
  };
}

describe("detourMl", () => {
  it("burns the consumption on 2 × distance × 1.3", () => {
    // 5 km → 13 km by road there and back; 13 km × 7 L/100 km = 0.91 L
    expect(detourMl(5_000, 7_000)).toBe(910);
  });

  it("rounds to whole ml", () => {
    // 2.6 km × 6.543 L/100 km = 170.118 ml
    expect(detourMl(1_000, 6_543)).toBe(170);
    expect(detourMl(1, 7_000)).toBe(0);
  });

  it("is 0 for a station at the current position", () => {
    expect(detourMl(0, 7_000)).toBe(0);
  });
});

describe("stationCost", () => {
  it("prices the refill and the detour fuel at the station's price", () => {
    const refill = { volumeMl: 40_000, consumptionMlPer100Km: 7_000 };
    expect(stationCost(1749, 5_000, refill)).toBe(1749 * 40_910);
  });

  it("leaves the detour out without a consumption", () => {
    const refill = { volumeMl: 40_000, consumptionMlPer100Km: null };
    expect(stationCost(1749, 5_000, refill)).toBe(1749 * 40_000);
  });
});

describe("detourConsumption", () => {
  const twoFull = [fullRefueling("1", 10_000, 40_000), fullRefueling("2", 11_000, 65_000)];

  it("takes the average of the refuelings over the manufacturer value", () => {
    // 65 L on 1000 km = 6.5 L/100 km
    expect(detourConsumption(twoFull, 5_000)).toBe(6_500);
  });

  it("falls back to the manufacturer value without an average", () => {
    expect(detourConsumption([fullRefueling("1", 10_000, 40_000)], 5_000)).toBe(5_000);
    expect(detourConsumption(undefined, 5_000)).toBe(5_000);
  });

  it("is null without either", () => {
    expect(detourConsumption([], null)).toBeNull();
    expect(detourConsumption(undefined, null)).toBeNull();
  });
});
