import type { StationPriceInput } from "./cheapestStation";
import { priceGaps } from "./priceGap";

function station(
  id: string,
  e10: number | null,
  overrides: Partial<StationPriceInput> = {},
): StationPriceInput {
  return {
    id,
    isOpen: true,
    distanceMeters: 1000,
    pricesTenthCents: { e5: null, e10, diesel: null },
    ...overrides,
  };
}

describe("priceGaps", () => {
  it("gives each dearer open station its gap to the cheapest, in tenths of a cent", () => {
    const gaps = priceGaps([station("a", 1689), station("b", 1729), station("c", 1694)], "e10");
    expect([...gaps]).toEqual([
      ["b", 40],
      ["c", 5],
    ]);
  });

  it("gives the cheapest station nothing, also if several share the price", () => {
    const gaps = priceGaps([station("a", 1689), station("b", 1689), station("c", 1700)], "e10");
    expect(gaps.has("a")).toBe(false);
    expect(gaps.has("b")).toBe(false);
    expect(gaps.get("c")).toBe(11);
  });

  it("gives nothing for a single open station", () => {
    expect(priceGaps([station("a", 1689)], "e10").size).toBe(0);
  });

  it("gives nothing for an empty list", () => {
    expect(priceGaps([], "e10").size).toBe(0);
  });

  it("ignores closed stations, also as the reference", () => {
    const gaps = priceGaps(
      [station("closed-cheap", 1500, { isOpen: false }), station("a", 1689), station("b", 1729)],
      "e10",
    );
    expect(gaps.has("closed-cheap")).toBe(false);
    expect(gaps.get("b")).toBe(40);
  });

  it("gives nothing if every station is closed", () => {
    const gaps = priceGaps(
      [station("a", 1689, { isOpen: false }), station("b", 1729, { isOpen: false })],
      "e10",
    );
    expect(gaps.size).toBe(0);
  });

  it("ignores stations without a price for the fuel", () => {
    const gaps = priceGaps([station("none", null), station("a", 1689), station("b", 1729)], "e10");
    expect(gaps.has("none")).toBe(false);
    expect(gaps.get("b")).toBe(40);
  });

  it("looks only at the chosen fuel", () => {
    const withE5 = (id: string, e5: number, e10: number): StationPriceInput =>
      station(id, e10, { pricesTenthCents: { e5, e10, diesel: null } });
    const stations = [withE5("a", 1800, 1700), withE5("b", 1790, 1750)];
    expect(priceGaps(stations, "e5").get("a")).toBe(10);
    expect(priceGaps(stations, "e10").get("b")).toBe(50);
  });
});
