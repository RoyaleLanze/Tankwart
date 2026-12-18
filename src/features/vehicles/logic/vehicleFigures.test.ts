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

function average(list: ConsumptionInput[]) {
  return vehicleFigures(INITIAL_KM, list).average;
}

describe("vehicleFigures odometer", () => {
  it("uses the initial odometer without a refueling", () => {
    expect(vehicleFigures(INITIAL_KM, []).odometerKm).toBe(INITIAL_KM);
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

  it("takes the odometer of a partial last refueling, but averages only closed intervals", () => {
    const list = [
      refueling("a", "2026-11-01", 10000, 40000),
      refueling("b", "2026-11-10", 10500, 30000), // 6,0 L/100 km
      refueling("c", "2026-11-20", 10800, 10000, { isFullTank: false }),
    ];
    expect(vehicleFigures(INITIAL_KM, list)).toEqual({
      odometerKm: 10800,
      average: { kind: "value", mlPer100Km: 6000 },
    });
  });
});

describe("vehicleFigures average", () => {
  it("has no value without a refueling", () => {
    expect(average([])).toEqual({ kind: "tooFewFullRefuelings" });
  });

  it("needs two full refuelings", () => {
    expect(average([refueling("a", "2026-11-01", 10500, 40000)])).toEqual({
      kind: "tooFewFullRefuelings",
    });
  });

  it("does not count partial refuelings as full ones", () => {
    const list = [
      refueling("a", "2026-11-01", 10500, 40000),
      refueling("b", "2026-11-10", 11000, 20000, { isFullTank: false }),
    ];
    expect(average(list)).toEqual({ kind: "tooFewFullRefuelings" });
  });

  it("weights the intervals by distance", () => {
    const list = [
      refueling("a", "2026-11-01", 10000, 40000),
      refueling("b", "2026-11-10", 10500, 30000), // 6,0 L/100 km
      refueling("c", "2026-11-20", 11500, 70000), // 7,0 L/100 km
    ];
    // 100 L over 1500 km
    expect(average(list)).toEqual({ kind: "value", mlPer100Km: 6667 });
  });

  it("counts only the intervals without a missed refueling", () => {
    const list = [
      refueling("a", "2026-11-01", 10000, 40000),
      refueling("b", "2026-11-10", 10500, 99000, { previousMissed: true }), // not counted
      refueling("c", "2026-11-20", 11500, 70000), // 7,0 L/100 km
    ];
    expect(average(list)).toEqual({ kind: "value", mlPer100Km: 7000 });
  });

  it("adds the liters of a partial refueling to the interval it lies in", () => {
    const list = [
      refueling("a", "2026-11-01", 10000, 40000),
      refueling("b", "2026-11-10", 10500, 20000, { isFullTank: false }),
      refueling("c", "2026-11-20", 11000, 55000),
    ];
    // 75 L over 1000 km
    expect(average(list)).toEqual({ kind: "value", mlPer100Km: 7500 });
  });

  it("does not count the interval after a missed first full refueling, but the next one", () => {
    const list = [
      refueling("a", "2026-11-01", 10000, 40000, { previousMissed: true }), // start only
      refueling("b", "2026-11-10", 10500, 30000), // 6,0 L/100 km
    ];
    expect(average(list)).toEqual({ kind: "value", mlPer100Km: 6000 });
  });

  it("explains a missing average with two full refuelings, all intervals with a gap", () => {
    const list = [
      refueling("a", "2026-11-01", 10000, 40000),
      refueling("b", "2026-11-10", 10500, 30000, { previousMissed: true }),
    ];
    expect(average(list)).toEqual({ kind: "noCountedInterval" });
  });
});

describe("vehicleFigures partial refuelings, rounding and input", () => {
  it("has no average with only partial refuelings, but still the latest odometer", () => {
    const list = [
      refueling("a", "2026-11-01", 10200, 20000, { isFullTank: false }),
      refueling("b", "2026-11-10", 10700, 25000, { isFullTank: false }),
      refueling("c", "2026-11-20", 11200, 30000, { isFullTank: false }),
    ];
    expect(vehicleFigures(INITIAL_KM, list)).toEqual({
      odometerKm: 11200,
      average: { kind: "tooFewFullRefuelings" },
    });
  });

  it("rounds down just below x,5 (3000,4 ml per 100 km gives 3000)", () => {
    const list = [
      refueling("a", "2026-11-01", 10000, 40000),
      refueling("b", "2026-11-10", 11000, 30004),
    ];
    expect(average(list)).toEqual({ kind: "value", mlPer100Km: 3000 });
  });

  it("rounds up exactly at x,5 (3000,5 ml per 100 km gives 3001)", () => {
    const list = [
      refueling("a", "2026-11-01", 10000, 40000),
      refueling("b", "2026-11-10", 11000, 30005),
    ];
    expect(average(list)).toEqual({ kind: "value", mlPer100Km: 3001 });
  });

  it("does not change or reorder the list it gets", () => {
    const list = [
      refueling("b", "2026-11-10", 10500, 30000),
      refueling("a", "2026-11-01", 10000, 40000),
    ];
    const copy = structuredClone(list);
    vehicleFigures(INITIAL_KM, list);
    expect(list).toEqual(copy);
  });
});

// The Corsa of supabase/seed/demo-data.sql plus one later refueling that was added by hand.
// The long last interval pulls the average down to 2,5 L/100 km; without it the seed gives 5,9.
describe("vehicleFigures with the seeded Corsa", () => {
  const CORSA_INITIAL_KM = 91500;
  const seed = [
    refueling("1", "2026-02-02", 91980, 25920),
    refueling("2", "2026-04-02", 92497, 31537),
    refueling("3", "2026-05-31", 93014, 30503),
    refueling("4", "2026-08-01", 93531, 29469),
    refueling("5", "2026-09-29", 93928, 16835, { isFullTank: false }),
    refueling("6", "2026-11-27", 94445, 37054),
  ];

  it("averages the seed alone to about 5,9 L/100 km", () => {
    const { average: result } = vehicleFigures(CORSA_INITIAL_KM, seed);
    expect(result).toEqual({ kind: "value", mlPer100Km: 5898 });
  });

  it("drops to 2,5 L/100 km with a 30 L refueling after 4.555 km", () => {
    const list = [...seed, refueling("7", "2026-11-29", 99000, 30000)];
    expect(vehicleFigures(CORSA_INITIAL_KM, list)).toEqual({
      odometerKm: 99000,
      average: { kind: "value", mlPer100Km: 2499 },
    });
  });
});
