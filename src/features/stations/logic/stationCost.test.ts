import { refueling } from "@/features/stats/__fixtures__/statsFixture";

import {
  costBreakdown,
  detourConsumption,
  detourMeters,
  detourMl,
  resolveDetour,
  stationCost,
} from "./stationCost";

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

  it("rounds half a ml up", () => {
    // 250 m × 2 × 1.3 × 1 L/100 km = 6.5 ml; 249 m gives 6.474 ml
    expect(detourMl(250, 1_000)).toBe(7);
    expect(detourMl(249, 1_000)).toBe(6);
  });

  it("is 0 for a station at the current position", () => {
    expect(detourMl(0, 7_000)).toBe(0);
  });

  it("is 0 for a consumption of 0, which is a value, not an unknown", () => {
    expect(detourMl(5_000, 0)).toBe(0);
  });

  it("stays exact for a far station (25 km)", () => {
    // 65 km by road there and back x 7 L/100 km = 4.55 L
    expect(detourMl(25_000, 7_000)).toBe(4_550);
  });

  it("rounds once for a far station and an uneven consumption", () => {
    // 65 km x 6.543 L/100 km = 4252.95 ml
    expect(detourMl(25_000, 6_543)).toBe(4_253);
  });
});

describe("detourMeters", () => {
  it.each([
    [0, 0],
    [730, 1_898],
    [5_000, 13_000],
    [1, 3],
  ])("is there and back on roads for %i m air line: %i m", (airLine, expected) => {
    expect(detourMeters(airLine)).toBe(expected);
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

  it("counts a consumption of 0 like a known one: no extra fuel, same cost", () => {
    const refill = { volumeMl: 40_000, consumptionMlPer100Km: 0 };
    expect(stationCost(1749, 5_000, refill)).toBe(1749 * 40_000);
  });

  it("adds no detour fuel at distance 0", () => {
    const refill = { volumeMl: 40_000, consumptionMlPer100Km: 7_000 };
    expect(stationCost(1749, 0, refill)).toBe(1749 * 40_000);
  });

  it("is only the detour fuel for a refill of 0 ml", () => {
    const refill = { volumeMl: 0, consumptionMlPer100Km: 7_000 };
    expect(stationCost(1749, 5_000, refill)).toBe(1749 * 910);
  });

  it("stays a whole number for a far station (25 km) and an uneven consumption", () => {
    const refill = { volumeMl: 40_000, consumptionMlPer100Km: 6_543 };
    const cost = stationCost(1749, 25_000, refill);
    expect(cost).toBe(1749 * (40_000 + 4_253));
    expect(Number.isSafeInteger(cost)).toBe(true);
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

  it("keeps the manufacturer value for an empty list", () => {
    expect(detourConsumption([], vehicle, TODAY)).toBe(5_000);
  });

  describe("at the edge of the 12-month window (today 2026-12-05: January to December 2026)", () => {
    // Both refuelings lie on or after `startedOn`, so the interval is valid on its own and
    // only the window border decides whether it counts.
    const closedOn = (date: string, startedOn = "2026-01-01") => [
      refueling({ refueledOn: startedOn, odometerKm: 10_000 }),
      refueling({ refueledOn: date, odometerKm: 11_000, volumeMl: 65_000 }),
    ];

    it("counts an interval closed on the first day of the window", () => {
      expect(detourConsumption(closedOn("2026-01-01"), vehicle, TODAY)).toBe(6_500);
    });

    it("leaves out an interval closed the day before the window", () => {
      expect(detourConsumption(closedOn("2025-12-31", "2025-12-01"), vehicle, TODAY)).toBe(5_000);
    });

    it("counts an interval closed later in the current month", () => {
      expect(detourConsumption(closedOn("2026-12-31"), vehicle, TODAY)).toBe(6_500);
    });

    it("leaves out an interval closed in the next month", () => {
      expect(detourConsumption(closedOn("2027-01-01"), vehicle, TODAY)).toBe(5_000);
    });
  });

  it("keeps a manufacturer value of 0 as 0, not as unknown", () => {
    const zero = { ...vehicle, manufacturerConsumptionMlPer100Km: 0 };
    expect(detourConsumption([], zero, TODAY)).toBe(0);
    expect(detourConsumption(undefined, zero, TODAY)).toBe(0);
    expect(detourConsumption(twoFull.slice(0, 1), zero, TODAY)).toBe(0);
  });

  it("prefers the average over a manufacturer value of 0", () => {
    const zero = { ...vehicle, manufacturerConsumptionMlPer100Km: 0 };
    expect(detourConsumption(twoFull, zero, TODAY)).toBe(6_500);
  });

  it("is null without either", () => {
    const noValue = { ...vehicle, manufacturerConsumptionMlPer100Km: null };
    expect(detourConsumption([], noValue, TODAY)).toBeNull();
    expect(detourConsumption(undefined, noValue, TODAY)).toBeNull();
  });
});

describe("resolveDetour", () => {
  it("counts the detour when it is on and the consumption is known", () => {
    expect(resolveDetour("on", 7_000)).toEqual({ mode: "included", consumptionMlPer100Km: 7_000 });
  });

  it("says unknown without a consumption", () => {
    expect(resolveDetour("on", null)).toEqual({ mode: "unknown", consumptionMlPer100Km: null });
  });

  it("lets the switch win over a known and over an unknown consumption", () => {
    expect(resolveDetour("off", 7_000)).toEqual({ mode: "off", consumptionMlPer100Km: null });
    expect(resolveDetour("off", null)).toEqual({ mode: "off", consumptionMlPer100Km: null });
  });
});

describe("costBreakdown", () => {
  const refill = { volumeMl: 40_000, consumptionMlPer100Km: 7_000 };

  it("adds refill and detour up to the total", () => {
    // 40 L × 1.749 € = 69.96 €; the detour fuel (910 ml) costs 1.59 €
    expect(costBreakdown(1749, 5_000, refill)).toEqual({
      refillCents: 6996,
      detourCents: 159,
      totalCents: 7155,
    });
  });

  it("has no detour cost without a consumption", () => {
    expect(costBreakdown(1749, 5_000, { ...refill, consumptionMlPer100Km: null })).toEqual({
      refillCents: 6996,
      detourCents: 0,
      totalCents: 6996,
    });
  });

  it("rounds the total once, so the lines still add up", () => {
    // refill 524.7 ct, detour 55 ml = 9.6 ct, together 534.3 ct → 534; rounding each line
    // separately would give 525 + 10 = 535
    expect(costBreakdown(1749, 300, { volumeMl: 3_000, consumptionMlPer100Km: 7_000 })).toEqual({
      refillCents: 525,
      detourCents: 9,
      totalCents: 534,
    });
  });

  it("rounds half a cent up", () => {
    // 5 L x 1.749 EUR/L = 874.5 ct -> 875 ct (an integer division would give 874)
    expect(costBreakdown(1749, 0, { volumeMl: 5_000, consumptionMlPer100Km: null })).toEqual({
      refillCents: 875,
      detourCents: 0,
      totalCents: 875,
    });
  });

  it("has no detour cost at distance 0", () => {
    expect(costBreakdown(1749, 0, refill)).toEqual({
      refillCents: 6996,
      detourCents: 0,
      totalCents: 6996,
    });
  });

  it("charges only the detour fuel for a refill of 0 ml", () => {
    // 910 ml x 1.749 EUR/L = 159.16 ct
    expect(costBreakdown(1749, 5_000, { ...refill, volumeMl: 0 })).toEqual({
      refillCents: 0,
      detourCents: 159,
      totalCents: 159,
    });
  });
});
