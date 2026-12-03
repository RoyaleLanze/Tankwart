import {
  type ConsumptionInput,
  consumptionByRefueling,
  type RefuelingConsumption,
} from "./consumption";
import {
  compareToAverage,
  consumptionInsights,
  MIN_INTERVALS_FOR_TREND,
  TREND_TOLERANCE_PERCENT,
} from "./consumptionTrend";

function interval(mlPer100Km: number, distanceKm = 500): RefuelingConsumption {
  return {
    kind: "interval",
    mlPer100Km,
    distanceKm,
    volumeMl: Math.round((mlPer100Km * distanceKm) / 100),
  };
}

function results(entries: [string, RefuelingConsumption][]) {
  return new Map(entries);
}

describe("compareToAverage", () => {
  it("is better below, worse above and equal at the average", () => {
    expect(compareToAverage(5000, 6000)).toBe("better");
    expect(compareToAverage(7000, 6000)).toBe("worse");
    expect(compareToAverage(6000, 6000)).toBe("equal");
  });

  it("treats exactly the tolerance as equal and one ml more as a trend", () => {
    const average = 10_000;
    const edge = (average * TREND_TOLERANCE_PERCENT) / 100;
    expect(compareToAverage(average + edge, average)).toBe("equal");
    expect(compareToAverage(average - edge, average)).toBe("equal");
    expect(compareToAverage(average + edge + 1, average)).toBe("worse");
    expect(compareToAverage(average - edge - 1, average)).toBe("better");
  });
});

describe("compareToAverage at a non-integer tolerance", () => {
  // 3 % of 5667 is 170.01 ml, so 170 ml away is still equal and 171 ml is a trend.
  it.each([
    [5837, "equal"],
    [5838, "worse"],
    [5497, "equal"],
    [5496, "better"],
  ] as const)("%i against 5667 is %s", (value, trend) => {
    expect(compareToAverage(value, 5667)).toBe(trend);
  });
});

describe("consumptionInsights", () => {
  it("is empty without refuelings", () => {
    expect(consumptionInsights(new Map()).size).toBe(0);
  });

  it(`needs at least ${MIN_INTERVALS_FOR_TREND} intervals`, () => {
    const single = results([
      ["start", { kind: "start" }],
      ["a", interval(6000)],
    ]);
    expect(consumptionInsights(single).size).toBe(0);
  });

  it("gives start, partial and uncounted entries no insight and ignores them in the average", () => {
    const mixed = results([
      ["start", { kind: "start" }],
      ["partial", { kind: "partial" }],
      ["gap", { kind: "notCounted" }],
      ["a", interval(5000)],
      ["b", interval(7000)],
    ]);
    const insights = consumptionInsights(mixed);
    expect([...insights.keys()].sort()).toEqual(["a", "b"]);
    expect(insights.get("a")?.averageMlPer100Km).toBe(6000);
  });

  it("compares with the distance-weighted average and marks the lowest value as best", () => {
    // 5000 over 1000 km and 7000 over 500 km: (50 L + 35 L) / 1500 km = 5667 ml/100 km
    const insights = consumptionInsights(
      results([
        ["low", interval(5000, 1000)],
        ["high", interval(7000, 500)],
      ]),
    );
    expect(insights.get("low")).toEqual({ trend: "better", isBest: true, averageMlPer100Km: 5667 });
    expect(insights.get("high")).toEqual({
      trend: "worse",
      isBest: false,
      averageMlPer100Km: 5667,
    });
  });

  it("marks all tied lowest intervals as best", () => {
    const insights = consumptionInsights(
      results([
        ["a", interval(5000)],
        ["b", interval(5000)],
        ["c", interval(8000)],
      ]),
    );
    expect(insights.get("a")?.isBest).toBe(true);
    expect(insights.get("b")?.isBest).toBe(true);
    expect(insights.get("c")?.isBest).toBe(false);
  });

  it("is equal and best for two identical intervals", () => {
    const insights = consumptionInsights(
      results([
        ["a", interval(6000)],
        ["b", interval(6000)],
      ]),
    );
    expect(insights.get("a")).toEqual({ trend: "equal", isBest: true, averageMlPer100Km: 6000 });
  });

  it("does not count an uncounted interval towards the minimum", () => {
    const insights = consumptionInsights(
      results([
        ["start", { kind: "start" }],
        ["a", interval(6000)],
        ["gap", { kind: "notCounted" }],
      ]),
    );
    expect(insights.size).toBe(0);
  });

  it("marks the best value independently of the trend", () => {
    // Average 6050: both are within the tolerance, still only the lower one is best.
    const insights = consumptionInsights(
      results([
        ["a", interval(6000)],
        ["b", interval(6100)],
      ]),
    );
    expect(insights.get("a")).toMatchObject({ trend: "equal", isBest: true });
    expect(insights.get("b")).toMatchObject({ trend: "equal", isBest: false });
  });

  it("does not depend on the order of the map", () => {
    const entries: [string, RefuelingConsumption][] = [
      ["a", interval(5000)],
      ["b", interval(7000)],
      ["c", interval(6000)],
    ];
    const forward = consumptionInsights(results(entries));
    const backward = consumptionInsights(results([...entries].reverse()));
    expect(Object.fromEntries(backward)).toEqual(Object.fromEntries(forward));
  });
});

describe("consumptionInsights from the full-tank method", () => {
  let nextId = 0;
  function refueling(overrides: Partial<ConsumptionInput>): ConsumptionInput {
    nextId += 1;
    return {
      id: `r${nextId}`,
      refueledOn: "2026-11-01",
      odometerKm: 0,
      volumeMl: 30_000,
      isFullTank: true,
      previousMissed: false,
      ...overrides,
    };
  }

  it("rates only the real intervals; a partial fill adds its volume, a gap is skipped", () => {
    const start = refueling({ refueledOn: "2026-11-01", odometerKm: 0 });
    const partial = refueling({
      refueledOn: "2026-11-05",
      odometerKm: 300,
      volumeMl: 20_000,
      isFullTank: false,
    });
    const first = refueling({ refueledOn: "2026-11-10", odometerKm: 500, volumeMl: 15_000 });
    const gap = refueling({ refueledOn: "2026-11-15", odometerKm: 1000, previousMissed: true });
    const last = refueling({ refueledOn: "2026-11-20", odometerKm: 1500 });

    const insights = consumptionInsights(
      consumptionByRefueling([start, partial, first, gap, last]),
    );

    // first: (20 + 15) L / 500 km = 7000, last: 30 L / 500 km = 6000, average 6500.
    expect([...insights.keys()].sort()).toEqual([first.id, last.id].sort());
    expect(insights.get(first.id)).toEqual({
      trend: "worse",
      isBest: false,
      averageMlPer100Km: 6500,
    });
    expect(insights.get(last.id)).toEqual({
      trend: "better",
      isBest: true,
      averageMlPer100Km: 6500,
    });
  });
});
