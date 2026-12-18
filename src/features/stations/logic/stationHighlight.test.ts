import type { Station } from "../types";
import { stationHighlight } from "./stationHighlight";
import type { Detour } from "./stationCost";

const INCLUDED: Detour = { mode: "included", consumptionMlPer100Km: 7_000 };
const OFF: Detour = { mode: "off", consumptionMlPer100Km: null };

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
      detour: "unknown",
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
    expect(stationHighlight(stations, "e5", TANK_ML, INCLUDED)).toEqual({
      cheapestId: "cheap",
      detour: "included",
      savings: {
        cents: 138,
        reference: { name: "Station near", distanceMeters: 1_000 },
      },
    });
  });

  it("leaves the detour out and says it was turned off, even with a known consumption", () => {
    // The detour would make "cheap" lose (see above); turned off, the prices decide again.
    const stations = [station("near", 1_000, 1799), station("far", 10_000, 1749)];
    expect(stationHighlight(stations, "e5", TANK_ML, OFF)).toEqual({
      cheapestId: "far",
      detour: "off",
      savings: { cents: 200, reference: { name: "Station near", distanceMeters: 1_000 } },
    });
  });

  it("calculates the savings for the chosen share of the tank", () => {
    const stations = [station("near", 800, 1799), station("cheap", 2500, 1749)];
    // 12.5 L × 5 ct/L = 0.625 € → 0.63 €
    expect(stationHighlight(stations, "e5", TANK_ML, OFF, 25)?.savings?.cents).toBe(63);
    expect(stationHighlight(stations, "e5", TANK_ML, OFF, 100)?.savings?.cents).toBe(250);
  });

  it("does not claim the detour without a tank size", () => {
    const stations = [station("near", 800, 1799), station("cheap", 2500, 1749)];
    expect(stationHighlight(stations, "e5", undefined, INCLUDED)?.detour).toBe("unknown");
    expect(stationHighlight(stations, "e5", undefined, OFF)?.detour).toBe("off");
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
      detour: "unknown",
      savings: null,
    });
  });

  it("has no savings if the nearest is exactly as cheap", () => {
    const stations = [station("a", 300, 1749), station("b", 2500, 1749)];
    expect(stationHighlight(stations, "e5", TANK_ML)).toEqual({
      cheapestId: "a",
      detour: "unknown",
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
      detour: "unknown",
      savings: null,
    });
    // A consumption alone must not let the detour decide: the cheapest price keeps the label.
    expect(stationHighlight(stations, "e5", undefined, INCLUDED)?.cheapestId).toBe("cheap");
  });

  it("has no savings but keeps the detour label if the nearest is also the cheapest", () => {
    const stations = [station("near", 1_000, 1749), station("far", 3_000, 1799)];
    expect(stationHighlight(stations, "e5", TANK_ML, INCLUDED)).toEqual({
      cheapestId: "near",
      detour: "included",
      savings: null,
    });
  });

  it("lets a far cheap station lose against a nearer one and claims no savings", () => {
    // 7 L/100 km: at 10 km the detour eats the 5 ct/L (see cheapestStation)
    const stations = [station("near", 1_000, 1799), station("far", 10_000, 1749)];
    expect(stationHighlight(stations, "e5", TANK_ML)?.cheapestId).toBe("far");
    expect(stationHighlight(stations, "e5", TANK_ML, INCLUDED)).toEqual({
      cheapestId: "near",
      detour: "included",
      savings: null,
    });
  });

  it("lets a far station lose at 25 km although it is much cheaper per liter", () => {
    // 7 L/100 km: the detour burns 4.55 L, 1749 × 44 550 > 1799 × 40 182
    const stations = [station("near", 1_000, 1799), station("far", 25_000, 1749)];
    expect(stationHighlight(stations, "e5", TANK_ML, INCLUDED)).toEqual({
      cheapestId: "near",
      detour: "included",
      savings: null,
    });
  });

  it("counts a consumption of 0 as known: no detour fuel, the far station wins", () => {
    const zero: Detour = { mode: "included", consumptionMlPer100Km: 0 };
    const stations = [station("near", 1_000, 1799), station("far", 25_000, 1749)];
    expect(stationHighlight(stations, "e5", TANK_ML, zero)).toEqual({
      cheapestId: "far",
      detour: "included",
      savings: { cents: 200, reference: { name: "Station near", distanceMeters: 1_000 } },
    });
  });

  it("claims the savings against a reference at distance 0", () => {
    // here 1799 × 40 000 → 7196 ct; cheap 1749 × 40 546 → 7091 ct
    const stations = [station("here", 0, 1799), station("cheap", 3_000, 1749)];
    expect(stationHighlight(stations, "e5", TANK_ML, INCLUDED)).toEqual({
      cheapestId: "cheap",
      detour: "included",
      savings: { cents: 105, reference: { name: "Station here", distanceMeters: 0 } },
    });
  });

  describe("with the detour and another share of the tank", () => {
    // near 1 km at 1799, cheap 3 km at 1749: see the table in cheapestStation.test.ts
    const stations = [station("near", 1_000, 1799), station("cheap", 3_000, 1749)];

    it("highlights the nearer station at 25 %, where the detour eats the saving", () => {
      expect(stationHighlight(stations, "e5", TANK_ML, INCLUDED, 25)).toEqual({
        cheapestId: "near",
        detour: "included",
        savings: null,
      });
    });

    it("saves 1.88 EUR at 100 % against the nearest", () => {
      expect(stationHighlight(stations, "e5", TANK_ML, INCLUDED, 100)).toEqual({
        cheapestId: "cheap",
        detour: "included",
        savings: { cents: 188, reference: { name: "Station near", distanceMeters: 1_000 } },
      });
    });
  });

  it("is null if no open station has a price for the fuel", () => {
    const stations = [station("closed", 100, 1749, { isOpen: false }), station("none", 200, null)];
    expect(stationHighlight(stations, "e5", TANK_ML)).toBeNull();
    expect(stationHighlight(stations, "e5", undefined)).toBeNull();
    expect(stationHighlight([], "e5", TANK_ML)).toBeNull();
    expect(stationHighlight(stations, "e5", TANK_ML, INCLUDED)).toBeNull();
  });
});
