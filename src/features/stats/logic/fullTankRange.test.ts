import { refueling } from "../__fixtures__/statsFixture";
import { fullTankRangeKm } from "./fullTankRange";
import { homeOverview } from "./overview";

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
    expect(fullTankRangeKm(TANK_ML, Number.NaN)).toBeNull();
    expect(fullTankRangeKm(TANK_ML, Number.POSITIVE_INFINITY)).toBeNull();
  });

  it("has no range without a tank size", () => {
    expect(fullTankRangeKm(0, 6_400)).toBeNull();
    expect(fullTankRangeKm(-1, 6_400)).toBeNull();
    expect(fullTankRangeKm(Number.NaN, 6_400)).toBeNull();
    expect(fullTankRangeKm(Number.POSITIVE_INFINITY, 6_400)).toBeNull();
  });

  it("rounds to 10 km, a half step up", () => {
    expect(fullTankRangeKm(24_400, 10_000)).toBe(240); // 244 km
    expect(fullTankRangeKm(24_500, 10_000)).toBe(250); // 245 km exactly
    expect(fullTankRangeKm(24_600, 10_000)).toBe(250); // 246 km
    expect(fullTankRangeKm(31_000, 4_000)).toBe(780); // 775 km exactly
    expect(fullTankRangeKm(30_999, 4_000)).toBe(770); // 774.98 km
  });

  it("handles very small and very large values", () => {
    expect(fullTankRangeKm(1, 6_400)).toBeNull(); // rounds to 0 km
    expect(fullTankRangeKm(5_000, 30_000)).toBe(20); // 16.7 km
    expect(fullTankRangeKm(5_000, 100_000)).toBe(10); // 5 km exactly
    expect(fullTankRangeKm(4_999, 100_000)).toBeNull(); // 4.999 km rounds to 0
    expect(fullTankRangeKm(150_000, 2_000)).toBe(7_500); // large tank, very frugal
  });
});

describe("fullTankRangeKm with the home overview", () => {
  const TODAY = "2026-12-03";
  // The second full tank closes a 625 km interval with 40 L: 6.4 L/100 km.
  const history = (firstDate: string, secondDate: string) => [
    refueling({ refueledOn: firstDate, odometerKm: 10_000 }),
    refueling({ refueledOn: secondDate, odometerKm: 10_625 }),
  ];

  it("uses the 12-month average the consumption tile shows", () => {
    const { averageConsumptionMlPer100Km } = homeOverview(
      history("2026-11-01", "2026-11-20"),
      9_000,
      TODAY,
    );
    expect(averageConsumptionMlPer100Km).toBe(6_400);
    expect(fullTankRangeKm(TANK_ML, averageConsumptionMlPer100Km)).toBe(780);
  });

  it("has no range when all refuelings are older than the window", () => {
    const { averageConsumptionMlPer100Km } = homeOverview(
      history("2025-10-01", "2025-10-20"),
      9_000,
      TODAY,
    );
    expect(averageConsumptionMlPer100Km).toBeNull();
    expect(fullTankRangeKm(TANK_ML, averageConsumptionMlPer100Km)).toBeNull();
  });
});
