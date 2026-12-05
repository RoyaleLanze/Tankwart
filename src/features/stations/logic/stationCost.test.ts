import { refueling } from "@/features/stats/__fixtures__/statsFixture";

import { detourConsumption, detourMl, stationCost } from "./stationCost";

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
  const TODAY = "2026-12-05";
  const vehicle = { initialOdometerKm: 9_000, manufacturerConsumptionMlPer100Km: 5_000 };
  // 65 L on 1000 km = 6.5 L/100 km
  const twoFull = [
    refueling({ refueledOn: "2026-11-01", odometerKm: 10_000 }),
    refueling({ refueledOn: "2026-11-20", odometerKm: 11_000, volumeMl: 65_000 }),
  ];

  it("takes the 12-month average of Home over the manufacturer value", () => {
    expect(detourConsumption(twoFull, vehicle, TODAY)).toBe(6_500);
  });

  it("falls back to the manufacturer value without an average in the window", () => {
    expect(detourConsumption(twoFull, vehicle, "2027-11-01")).toBe(5_000);
    expect(detourConsumption(twoFull.slice(0, 1), vehicle, TODAY)).toBe(5_000);
    expect(detourConsumption(undefined, vehicle, TODAY)).toBe(5_000);
  });

  it("is null without either", () => {
    const noValue = { ...vehicle, manufacturerConsumptionMlPer100Km: null };
    expect(detourConsumption([], noValue, TODAY)).toBeNull();
    expect(detourConsumption(undefined, noValue, TODAY)).toBeNull();
  });
});
