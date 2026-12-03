import { fullTankRangeKm } from "./fullTankRange";

const TANK_ML = 50_000;

describe("fullTankRangeKm", () => {
  it("divides the tank by the average consumption", () => {
    expect(fullTankRangeKm(TANK_ML, 6_400)).toBe(780); // 781.25 km
    expect(fullTankRangeKm(TANK_ML, 5_000)).toBe(1_000);
  });

  it("has no range without an average", () => {
    expect(fullTankRangeKm(TANK_ML, null)).toBeNull();
    expect(fullTankRangeKm(TANK_ML, 0)).toBeNull();
    expect(fullTankRangeKm(TANK_ML, -1)).toBeNull();
  });

  it("has no range without a tank size", () => {
    expect(fullTankRangeKm(0, 6_400)).toBeNull();
    expect(fullTankRangeKm(-1, 6_400)).toBeNull();
    expect(fullTankRangeKm(Number.NaN, 6_400)).toBeNull();
  });

  it("rounds to 10 km, a half step up", () => {
    expect(fullTankRangeKm(24_400, 10_000)).toBe(240); // 244 km
    expect(fullTankRangeKm(24_500, 10_000)).toBe(250); // 245 km exactly
    expect(fullTankRangeKm(24_600, 10_000)).toBe(250); // 246 km
  });

  it("handles very small and very large values", () => {
    expect(fullTankRangeKm(1, 6_400)).toBeNull(); // rounds to 0 km
    expect(fullTankRangeKm(5_000, 30_000)).toBe(20); // 16.7 km
    expect(fullTankRangeKm(150_000, 2_000)).toBe(7_500); // large tank, very frugal
  });
});
