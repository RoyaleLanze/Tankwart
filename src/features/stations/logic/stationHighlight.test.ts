import type { Station } from "../types";
import { stationHighlight } from "./stationHighlight";

const TANK_ML = 50_000;

function station(
  id: string,
  distanceMeters: number,
  e5: number | null,
  overrides: Partial<Station> = {},
): Station {
  return {
    id,
    name: `Station ${id}`,
    brand: null,
    street: null,
    houseNumber: null,
    place: null,
    isOpen: true,
    distanceMeters,
    pricesTenthCents: { e5, e10: null, diesel: null },
    ...overrides,
  };
}

describe("stationHighlight", () => {
  it("names the cheapest station and the savings with the nearest one as reference", () => {
    const stations = [station("near", 800, 1799), station("cheap", 2500, 1749)];
    // 40 L × 5 ct/L = 2.00 €
    expect(stationHighlight(stations, "e5", TANK_ML)).toEqual({
      cheapestId: "cheap",
      detourIncluded: false,
      savings: {
        cents: 200,
        reference: { name: "Station near", distanceMeters: 800 },
      },
    });
  });

  it("highlights the lowest cost including the detour if the consumption is known", () => {
    // 7 L/100 km: at 10 km the detour eats the 5 ct/L, at 3 km it does not (see cheapestStation)
    const stations = [
      station("near", 1_000, 1799),
      station("far", 10_000, 1749),
      station("cheap", 3_000, 1749),
    ];
    expect(stationHighlight(stations, "e5", TANK_ML, 7_000)).toEqual({
      cheapestId: "cheap",
      detourIncluded: true,
      savings: {
        cents: 137,
        reference: { name: "Station near", distanceMeters: 1_000 },
      },
    });
  });

  it("uses the nearest OPEN station as reference, not a closer closed one", () => {
    const stations = [
      station("closed", 100, 1999, { isOpen: false }),
      station("open", 900, 1799),
      station("cheap", 3000, 1749),
    ];
    expect(stationHighlight(stations, "e5", TANK_ML)?.savings?.reference.name).toBe("Station open");
  });

  it("has no savings if the cheapest station is the nearest", () => {
    const stations = [station("near", 300, 1749), station("far", 2500, 1799)];
    expect(stationHighlight(stations, "e5", TANK_ML)).toEqual({
      cheapestId: "near",
      detourIncluded: false,
      savings: null,
    });
  });

  it("has no savings if the nearest is exactly as cheap", () => {
    const stations = [station("a", 300, 1749), station("b", 2500, 1749)];
    expect(stationHighlight(stations, "e5", TANK_ML)).toEqual({
      cheapestId: "a",
      detourIncluded: false,
      savings: null,
    });
  });

  it("has no savings that round down to zero cents", () => {
    const stations = [station("near", 300, 1750), station("cheap", 2500, 1749)];
    expect(stationHighlight(stations, "e5", 1_000)?.savings).toBeNull();
  });

  it("keeps the label but drops the savings without a tank size", () => {
    const stations = [station("near", 800, 1799), station("cheap", 2500, 1749)];
    expect(stationHighlight(stations, "e5", undefined)).toEqual({
      cheapestId: "cheap",
      detourIncluded: false,
      savings: null,
    });
    // A consumption alone must not let the detour decide: the cheapest price keeps the label.
    expect(stationHighlight(stations, "e5", undefined, 7_000)?.cheapestId).toBe("cheap");
  });

  it("is null if no open station has a price for the fuel", () => {
    const stations = [station("closed", 100, 1749, { isOpen: false }), station("none", 200, null)];
    expect(stationHighlight(stations, "e5", TANK_ML)).toBeNull();
    expect(stationHighlight(stations, "e5", undefined)).toBeNull();
    expect(stationHighlight([], "e5", TANK_ML)).toBeNull();
    expect(stationHighlight(stations, "e5", TANK_ML, 7_000)).toBeNull();
  });
});
