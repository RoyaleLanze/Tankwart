import type { StationPriceInput } from "./cheapestStation";
import {
  DEFAULT_RADIUS_KM,
  RADIUS_OPTIONS_KM,
  nextRadius,
  sortStations,
  type RadiusKm,
} from "./sortStations";

function station(
  id: string,
  distanceMeters: number,
  e5: number | null,
  overrides: Partial<StationPriceInput> = {},
): StationPriceInput {
  return {
    id,
    isOpen: true,
    distanceMeters,
    pricesTenthCents: { e5, e10: null, diesel: null },
    ...overrides,
  };
}

const ids = (stations: StationPriceInput[]) => stations.map((s) => s.id);

describe("sortStations by savings", () => {
  // 40 L at 7 L/100 km: near 1799 × 40 182, middle 1749 × 40 546, far 1749 × 41 820 (see cheapestStation)
  const REFILL = { volumeMl: 40_000, consumptionMlPer100Km: 7_000 };
  const stations = [
    station("far", 10_000, 1749),
    station("near", 1_000, 1799),
    station("middle", 3_000, 1749),
  ];

  it("orders by the cost including the detour", () => {
    expect(ids(sortStations(stations, "e5", "savings", REFILL))).toEqual(["middle", "near", "far"]);
  });

  it("falls back to the price order without a consumption or a vehicle", () => {
    const byPrice = ["middle", "far", "near"];
    const priceOnly = { ...REFILL, consumptionMlPer100Km: null };
    expect(ids(sortStations(stations, "e5", "savings", priceOnly))).toEqual(byPrice);
    expect(ids(sortStations(stations, "e5", "savings"))).toEqual(byPrice);
  });

  it("orders only closed stations by their cost as well", () => {
    const closed = stations.map((s) => ({ ...s, isOpen: false }));
    expect(ids(sortStations(closed, "e5", "savings", REFILL))).toEqual(["middle", "near", "far"]);
  });

  it("puts closed stations after open ones and stations without a price last", () => {
    const mixed = [
      station("noPrice", 100, null),
      station("closed", 200, 1599, { isOpen: false }),
      ...stations,
    ];
    expect(ids(sortStations(mixed, "e5", "savings", REFILL))).toEqual([
      "middle",
      "near",
      "far",
      "closed",
      "noPrice",
    ]);
  });
});

describe("radius options", () => {
  it("offers 2, 5, 10 and 25 km with 5 km as default (M9)", () => {
    expect(RADIUS_OPTIONS_KM).toEqual([2, 5, 10, 25]);
    expect(DEFAULT_RADIUS_KM).toBe(5);
  });
});

describe("nextRadius", () => {
  it.each([
    [2, 5],
    [5, 10],
    [10, 25],
  ] as const)("is %i km -> %i km", (current, expected) => {
    expect(nextRadius(current)).toBe(expected);
  });

  it("is null at the biggest radius", () => {
    expect(nextRadius(25)).toBeNull();
  });

  it("is null for a value that is not a radius step", () => {
    expect(nextRadius(7 as RadiusKm)).toBeNull();
  });
});

describe("sortStations", () => {
  const stations = [
    station("farCheap", 4000, 1699),
    station("near", 300, 1799),
    station("middle", 1500, 1749),
  ];

  it("sorts by price, cheapest first", () => {
    expect(ids(sortStations(stations, "e5", "price"))).toEqual(["farCheap", "middle", "near"]);
  });

  it("sorts by distance, nearest first", () => {
    expect(ids(sortStations(stations, "e5", "distance"))).toEqual(["near", "middle", "farCheap"]);
  });

  it("puts stations without a price for the fuel last, nearest first", () => {
    const withGaps = [
      station("noPriceFar", 3000, null),
      station("noPriceNear", 100, null),
      ...stations,
    ];
    expect(ids(sortStations(withGaps, "e5", "price"))).toEqual([
      "farCheap",
      "middle",
      "near",
      "noPriceNear",
      "noPriceFar",
    ]);
    expect(ids(sortStations(withGaps, "e5", "distance")).slice(-2)).toEqual([
      "noPriceNear",
      "noPriceFar",
    ]);
  });

  it("uses the price of the selected fuel", () => {
    const mixed = [
      station("a", 100, 1700, { pricesTenthCents: { e5: 1700, e10: null, diesel: 1659 } }),
      station("b", 800, 1800, { pricesTenthCents: { e5: 1800, e10: null, diesel: 1609 } }),
    ];
    expect(ids(sortStations(mixed, "e5", "price"))).toEqual(["a", "b"]);
    expect(ids(sortStations(mixed, "diesel", "price"))).toEqual(["b", "a"]);
    expect(ids(sortStations(mixed, "e10", "price"))).toEqual(["a", "b"]);
  });

  it("breaks a price tie by distance and a distance tie by price", () => {
    const ties = [
      station("far", 900, 1749),
      station("near", 200, 1749),
      station("dear", 200, 1799),
    ];
    expect(ids(sortStations(ties, "e5", "price"))).toEqual(["near", "far", "dear"]);
    expect(ids(sortStations(ties, "e5", "distance"))).toEqual(["near", "dear", "far"]);
  });

  it("lets the id decide when price and distance are equal, independent of input order", () => {
    const same = [station("b", 500, 1749), station("a", 500, 1749)];
    expect(ids(sortStations(same, "e5", "price"))).toEqual(["a", "b"]);
    expect(ids(sortStations([...same].reverse(), "e5", "distance"))).toEqual(["a", "b"]);
  });

  it("puts closed stations after all open ones when sorting by price", () => {
    const withClosed = [
      station("closedCheap", 2000, 1699, { isOpen: false }),
      station("openDear", 300, 1799),
      station("closedDear", 100, 1749, { isOpen: false }),
      station("openCheap", 900, 1749),
    ];
    expect(ids(sortStations(withClosed, "e5", "price"))).toEqual([
      "openCheap",
      "openDear",
      "closedCheap",
      "closedDear",
    ]);
  });

  it("keeps stations without a price last, open or closed, nearest first", () => {
    const mixed = [
      station("closedNoPrice", 50, null, { isOpen: false }),
      station("openNoPrice", 100, null),
      station("closedPriced", 500, 1699, { isOpen: false }),
    ];
    expect(ids(sortStations(mixed, "e5", "price"))).toEqual([
      "closedPriced",
      "closedNoPrice",
      "openNoPrice",
    ]);
  });

  it("mixes open and closed stations when sorting by distance", () => {
    const withClosed = [
      station("open", 300, 1799),
      station("closedNear", 100, 1699, { isOpen: false }),
    ];
    expect(ids(sortStations(withClosed, "e5", "distance"))).toEqual(["closedNear", "open"]);
  });

  it("puts a station without a diesel price last even if it is nearer and has an e5 price", () => {
    const fuels = [
      station("onlyE5", 100, 1699),
      station("hasDiesel", 4000, 1800, { pricesTenthCents: { e5: 1800, e10: null, diesel: 1609 } }),
    ];
    expect(ids(sortStations(fuels, "diesel", "price"))).toEqual(["hasDiesel", "onlyE5"]);
    expect(ids(sortStations(fuels, "diesel", "distance"))).toEqual(["hasDiesel", "onlyE5"]);
  });

  it("sorts by price when all stations are closed", () => {
    const allClosed = [
      station("dear", 100, 1799, { isOpen: false }),
      station("cheap", 3000, 1699, { isOpen: false }),
      station("middle", 500, 1749, { isOpen: false }),
    ];
    expect(ids(sortStations(allClosed, "e5", "price"))).toEqual(["cheap", "middle", "dear"]);
  });

  it("puts the open station first on equal price and distance, before the id rule", () => {
    const tied = [station("a", 500, 1749, { isOpen: false }), station("b", 500, 1749)];
    expect(ids(sortStations(tied, "e5", "price"))).toEqual(["b", "a"]);
  });

  it("handles a single station with and without a price", () => {
    expect(ids(sortStations([station("priced", 500, 1749)], "e5", "price"))).toEqual(["priced"]);
    expect(ids(sortStations([station("unpriced", 500, null)], "e5", "price"))).toEqual([
      "unpriced",
    ]);
  });

  it("returns an empty list for no stations", () => {
    expect(sortStations([], "e5", "price")).toEqual([]);
  });

  it("does not reorder the input array", () => {
    sortStations(stations, "e5", "price");
    expect(ids(stations)).toEqual(["farCheap", "near", "middle"]);
  });
});
