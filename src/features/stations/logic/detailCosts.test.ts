import { detailCosts, parseCostRoute, resolveDetailCosts } from "./detailCosts";
import type { Detour } from "./stationCost";

const PRICES = { e5: 1799, e10: 1749, diesel: null };
const ROUTE = { fuelType: "e10", distanceMeters: 5_000 } as const;
const INCLUDED: Detour = { mode: "included", consumptionMlPer100Km: 7_000 };

describe("parseCostRoute", () => {
  it("reads distance and fuel", () => {
    expect(parseCostRoute("5000", "e10")).toEqual(ROUTE);
    expect(parseCostRoute("0", "diesel")).toEqual({ fuelType: "diesel", distanceMeters: 0 });
  });

  it.each([
    [undefined, "e10"],
    ["5000", undefined],
    ["", "e10"],
    [" ", "e10"],
    ["far", "e10"],
    ["-1", "e10"],
    ["Infinity", "e10"],
    ["5000", "super"],
    ["5000", "E10"],
    ["NaN", "e10"],
    ["-Infinity", "e10"],
  ])("is null for distance %p and fuel %p", (distance, fuel) => {
    expect(parseCostRoute(distance, fuel)).toBeNull();
  });
});

describe("detailCosts", () => {
  it("splits the cost into refill, detour and total", () => {
    // 40 L × 1.749 € = 69.96 €; detour 0.91 L × 1.749 € = 1.59 €; together 71.55 €
    expect(detailCosts(PRICES, ROUTE, 40_000, INCLUDED)).toEqual({
      fuelType: "e10",
      volumeMl: 40_000,
      detour: "included",
      detourMeters: 13_000,
      refillCents: 6996,
      detourCents: 159,
      totalCents: 7155,
    });
  });

  it.each(["off", "unknown"] as const)("has no detour when the mode is %s", (mode) => {
    const costs = detailCosts(PRICES, ROUTE, 40_000, { mode, consumptionMlPer100Km: null });
    expect(costs).toMatchObject({
      detour: mode,
      detourMeters: null,
      detourCents: 0,
      totalCents: 6996,
    });
  });

  it("rounds the total once, so the lines still add up", () => {
    // refill 524.7 ct, detour 55 ml = 9.6 ct, together 534.3 ct → 534; separately 525 + 10
    const route = { fuelType: "e10", distanceMeters: 300 } as const;
    const prices = { e5: 1749, e10: 1749, diesel: null };
    expect(detailCosts(prices, route, 3_000, INCLUDED)).toMatchObject({
      refillCents: 525,
      detourCents: 9,
      totalCents: 534,
    });
  });

  it.each([
    [5_000, 40_000],
    [300, 3_000],
    [0, 40_000],
    [25_000, 12_500],
  ])("adds refill and detour up to the total at %i m and %i ml", (distanceMeters, volumeMl) => {
    const costs = detailCosts(PRICES, { ...ROUTE, distanceMeters }, volumeMl, INCLUDED);
    expect(costs).not.toBeNull();
    expect(costs!.refillCents + costs!.detourCents).toBe(costs!.totalCents);
  });

  it("has no detour cost at distance 0, but the mode stays included", () => {
    const costs = detailCosts(PRICES, { ...ROUTE, distanceMeters: 0 }, 40_000, INCLUDED);
    expect(costs).toMatchObject({ detour: "included", detourMeters: 0, detourCents: 0 });
  });

  it("has no detour cost with a consumption of 0", () => {
    const zero: Detour = { mode: "included", consumptionMlPer100Km: 0 };
    expect(detailCosts(PRICES, ROUTE, 40_000, zero)).toMatchObject({
      detour: "included",
      detourMeters: 13_000,
      detourCents: 0,
      totalCents: 6996,
    });
  });

  it("charges only the detour for a refill of 0 ml", () => {
    expect(detailCosts(PRICES, ROUTE, 0, INCLUDED)).toMatchObject({
      volumeMl: 0,
      refillCents: 0,
      detourCents: 159,
      totalCents: 159,
    });
  });

  it("uses the price of the fuel the list was sorted for", () => {
    const costs = detailCosts(PRICES, { ...ROUTE, fuelType: "e5" }, 10_000, INCLUDED);
    // 10 L × 1.799 € = 17.99 €
    expect(costs?.refillCents).toBe(1799);
  });

  it("is null if the station does not sell the fuel", () => {
    expect(detailCosts(PRICES, { ...ROUTE, fuelType: "diesel" }, 40_000, INCLUDED)).toBeNull();
  });
});

describe("resolveDetailCosts", () => {
  const REFILL = { volumeMl: 40_000, consumptionMlPer100Km: 7_000 };
  const input = { refill: REFILL, tankSharePercent: 80, detour: INCLUDED };

  it("gives the breakdown and the share it is for", () => {
    expect(resolveDetailCosts(PRICES, ROUTE, input)).toEqual({
      status: "ok",
      costs: detailCosts(PRICES, ROUTE, 40_000, INCLUDED),
      tankSharePercent: 80,
    });
  });

  it("names a missing route first, even without a vehicle", () => {
    expect(resolveDetailCosts(PRICES, null, { ...input, refill: undefined })).toEqual({
      status: "unavailable",
      reason: "noRoute",
      fuelType: null,
    });
  });

  it("names a missing vehicle", () => {
    expect(resolveDetailCosts(PRICES, ROUTE, { ...input, refill: undefined })).toEqual({
      status: "unavailable",
      reason: "noVehicle",
      fuelType: "e10",
    });
  });

  it("names a fuel the station does not sell", () => {
    const route = { ...ROUTE, fuelType: "diesel" } as const;
    expect(resolveDetailCosts(PRICES, route, input)).toEqual({
      status: "unavailable",
      reason: "fuelNotOffered",
      fuelType: "diesel",
    });
  });
});
