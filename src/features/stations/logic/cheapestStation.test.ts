import { cheapestStation, savingsVolumeMl, type StationPriceInput } from "./cheapestStation";

const TANK_ML = 50_000;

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

describe("savingsVolumeMl", () => {
  it.each([
    [25, 12_500],
    [50, 25_000],
    [80, 40_000],
    [100, 50_000],
  ] as const)("takes %i %% of a 50 L tank", (share, expectedMl) => {
    expect(savingsVolumeMl(50_000, share)).toBe(expectedMl);
  });

  it("is 0 for an unknown tank size of 0", () => {
    expect(savingsVolumeMl(0, 80)).toBe(0);
  });

  it("rounds to whole ml", () => {
    // 80 % of 12 345 ml = 9876 ml exactly, of 12 346 ml = 9876.8 ml → 9877 ml
    expect(savingsVolumeMl(12_345, 80)).toBe(9876);
    expect(savingsVolumeMl(12_346, 80)).toBe(9877);
    // 25 % of 12 346 ml = 3086.5 ml → 3087 ml
    expect(savingsVolumeMl(12_346, 25)).toBe(3087);
  });
});

describe("cheapestStation", () => {
  it("returns the cheapest station and the savings against the nearest", () => {
    const stations = [station("near", 300, 1799), station("cheap", 2500, 1749)];
    // 40 L × 5 ct/L = 2.00 €
    expect(cheapestStation(stations, "e5", TANK_ML)).toEqual({
      cheapestId: "cheap",
      nearestId: "near",
      volumeMl: 40_000,
      savingsCents: 200,
      detourIncluded: false,
    });
  });

  it("scales volume and savings with the chosen share of the tank", () => {
    const stations = [station("near", 300, 1799), station("cheap", 2500, 1749)];
    // 25 L × 5 ct/L = 1.25 €
    expect(cheapestStation(stations, "e5", TANK_ML, null, 50)).toMatchObject({
      volumeMl: 25_000,
      savingsCents: 125,
    });
  });

  it("lets a smaller share tip the choice towards the nearer station", () => {
    // 7 L/100 km, 5 km away: the detour costs 0.91 L × 1.749 € = 1.59 €. It eats the saving on
    // 12.5 L (0.63 €) but not the one on a full 50 L tank (2.50 €).
    const stations = [station("near", 500, 1799), station("far", 5_000, 1749)];
    const consumption = 7_000;
    expect(cheapestStation(stations, "e5", TANK_ML, consumption, 25)?.cheapestId).toBe("near");
    expect(cheapestStation(stations, "e5", TANK_ML, consumption, 100)?.cheapestId).toBe("far");
  });

  it("saves nothing when the nearest station is the cheapest", () => {
    const stations = [station("near", 300, 1749), station("far", 2500, 1799)];
    expect(cheapestStation(stations, "e5", TANK_ML)).toMatchObject({
      cheapestId: "near",
      nearestId: "near",
      savingsCents: 0,
    });
  });

  it("works with a single station", () => {
    expect(cheapestStation([station("only", 900, 1749)], "e5", TANK_ML)).toMatchObject({
      cheapestId: "only",
      nearestId: "only",
      savingsCents: 0,
    });
  });

  it("prefers the lower price with a tank size of 0 and no consumption", () => {
    const stations = [station("near", 300, 1799), station("cheap", 2500, 1749)];
    expect(cheapestStation(stations, "e5", 0)).toEqual({
      cheapestId: "cheap",
      nearestId: "near",
      volumeMl: 0,
      savingsCents: 0,
      detourIncluded: false,
    });
  });

  it("returns null for an empty list", () => {
    expect(cheapestStation([], "e5", TANK_ML)).toBeNull();
  });

  it("ignores closed stations, also as reference", () => {
    const stations = [
      station("closedCheap", 100, 1599, { isOpen: false }),
      station("near", 400, 1799),
      station("cheap", 2000, 1749),
    ];
    expect(cheapestStation(stations, "e5", TANK_ML)).toMatchObject({
      cheapestId: "cheap",
      nearestId: "near",
      savingsCents: 200,
    });
  });

  it("returns null if all stations are closed", () => {
    const stations = [station("a", 100, 1749, { isOpen: false })];
    expect(cheapestStation(stations, "e5", TANK_ML)).toBeNull();
  });

  it("ignores stations without a price for the selected fuel", () => {
    const stations = [
      station("noE5", 100, null),
      station("near", 400, 1799),
      station("cheap", 900, 1759),
    ];
    expect(cheapestStation(stations, "e5", TANK_ML)).toMatchObject({
      cheapestId: "cheap",
      nearestId: "near",
      savingsCents: 160,
    });
  });

  it("uses the price of the selected fuel", () => {
    const stations = [
      station("a", 100, 1700, { pricesTenthCents: { e5: 1700, e10: null, diesel: 1659 } }),
      station("b", 800, 1800, { pricesTenthCents: { e5: 1800, e10: null, diesel: 1609 } }),
    ];
    expect(cheapestStation(stations, "e5", TANK_ML)?.cheapestId).toBe("a");
    expect(cheapestStation(stations, "diesel", TANK_ML)).toMatchObject({
      cheapestId: "b",
      nearestId: "a",
      savingsCents: 200,
    });
  });

  it("returns null if no station sells the fuel", () => {
    expect(cheapestStation([station("a", 100, 1749)], "diesel", TANK_ML)).toBeNull();
  });

  it("prefers the nearer station when two are equally cheap", () => {
    const stations = [
      station("farCheap", 3000, 1749),
      station("nearCheap", 1200, 1749),
      station("nearest", 200, 1799),
    ];
    expect(cheapestStation(stations, "e5", TANK_ML)?.cheapestId).toBe("nearCheap");
  });

  it("takes the cheaper one as reference when two are equally near", () => {
    const stations = [
      station("dear", 500, 1899),
      station("fair", 500, 1799),
      station("cheap", 2000, 1749),
    ];
    expect(cheapestStation(stations, "e5", TANK_ML)).toMatchObject({
      nearestId: "fair",
      savingsCents: 200,
    });
  });

  it("lets the id decide when distance and price are equal", () => {
    const stations = [
      station("refB", 300, 1799),
      station("refA", 300, 1799),
      station("cheap", 2000, 1749),
    ];
    expect(cheapestStation(stations, "e5", TANK_ML)).toMatchObject({
      cheapestId: "cheap",
      nearestId: "refA",
      savingsCents: 200,
    });
    expect(cheapestStation([...stations].reverse(), "e5", TANK_ML)?.nearestId).toBe("refA");
  });

  it("does not depend on the order of the input", () => {
    const stations = [station("b", 500, 1749), station("a", 500, 1749), station("c", 100, 1799)];
    const reversed = [...stations].reverse();
    expect(cheapestStation(stations, "e5", TANK_ML)).toEqual(
      cheapestStation(reversed, "e5", TANK_ML),
    );
    expect(cheapestStation(stations, "e5", TANK_ML)?.cheapestId).toBe("a");
  });

  it("does not reorder the input array", () => {
    const stations = [station("far", 2000, 1749), station("near", 100, 1799)];
    cheapestStation(stations, "e5", TANK_ML);
    expect(stations.map((s) => s.id)).toEqual(["far", "near"]);
  });

  it("subtracts the totals rounded to cents, like the detail shows them", () => {
    // 80 % of 6250 ml = 5000 ml: 875.0 ct − 874.5 ct → 875 − 875 = 0 ct (raw difference 0.5 ct)
    const stations = [station("near", 100, 1750), station("cheap", 900, 1749)];
    expect(cheapestStation(stations, "e5", 6_250)?.savingsCents).toBe(0);
    // 4999 ml: 874.825 ct − 874.325 ct → 875 − 874 = 1 ct (raw difference 0.5 ct)
    expect(cheapestStation(stations, "e5", 6_249)?.savingsCents).toBe(1);
  });

  it("rounds the savings to whole cents", () => {
    // 80 % of 45 L = 36 L; 36 L × 0.3 ct/L = 10.8 ct → 11 ct
    const stations = [station("near", 100, 1752), station("cheap", 900, 1749)];
    expect(cheapestStation(stations, "e5", 45_000)?.savingsCents).toBe(11);
    // 80 % of 52.5 L = 42 L; 42 L × 0.1 ct/L = 4.2 ct → 4 ct
    const tenth = [station("near", 100, 1750), station("cheap", 900, 1749)];
    expect(cheapestStation(tenth, "e5", 52_500)?.savingsCents).toBe(4);
  });

  describe("with a consumption of 0 (a known value, not an unknown one)", () => {
    it("counts no detour fuel, so the price decides, but still reports the detour as included", () => {
      // At 10 km a consumption of 7 L/100 km would let "near" win (see below)
      const stations = [station("near", 1_000, 1799), station("far", 10_000, 1749)];
      expect(cheapestStation(stations, "e5", TANK_ML, 0)).toEqual({
        cheapestId: "far",
        nearestId: "near",
        volumeMl: 40_000,
        savingsCents: 200,
        detourIncluded: true,
      });
    });

    it("gives the same result as without a consumption, apart from the flag", () => {
      const stations = [station("near", 300, 1799), station("far", 25_000, 1749)];
      expect(cheapestStation(stations, "e5", TANK_ML, 0)).toEqual({
        ...cheapestStation(stations, "e5", TANK_ML),
        detourIncluded: true,
      });
    });
  });

  describe("with the detour (7 L/100 km)", () => {
    const CONSUMPTION = 7_000;
    // Costs for 40 L: near (1 km) 1799 × (40 000 + 182) ml, cheap at 3 km 1749 × (40 000 + 546) ml.
    it("subtracts the extra detour from the savings", () => {
      const stations = [station("near", 1_000, 1799), station("cheap", 3_000, 1749)];
      // 7 228.74 ct → 7 229 and 7 091.50 ct → 7 091: the difference of the rounded totals, as in
      // the detail, is 138 ct (the raw difference is 137.2 ct); without the detour it is 200 ct
      expect(cheapestStation(stations, "e5", TANK_ML, CONSUMPTION)).toEqual({
        cheapestId: "cheap",
        nearestId: "near",
        volumeMl: 40_000,
        savingsCents: 138,
        detourIncluded: true,
      });
    });

    it("lets a far cheap station lose against a nearer one", () => {
      // At 10 km the detour burns 1.82 L: 1749 × 41 820 = 73 143 180 > 72 287 418
      const stations = [station("near", 1_000, 1799), station("far", 10_000, 1749)];
      expect(cheapestStation(stations, "e5", TANK_ML)?.cheapestId).toBe("far");
      expect(cheapestStation(stations, "e5", TANK_ML, CONSUMPTION)).toMatchObject({
        cheapestId: "near",
        nearestId: "near",
        savingsCents: 0,
      });
    });

    it("prefers the nearer of two equal prices and saves nothing", () => {
      const stations = [station("far", 3_000, 1749), station("near", 500, 1749)];
      expect(cheapestStation(stations, "e5", TANK_ML, CONSUMPTION)).toMatchObject({
        cheapestId: "near",
        savingsCents: 0,
      });
    });

    it("lets the detour alone decide with an unknown tank size (0)", () => {
      // Detour only: near 1799 × 182 = 327 418, cheap 1749 × 546 = 954 954
      const stations = [station("near", 1_000, 1799), station("cheap", 3_000, 1749)];
      expect(cheapestStation(stations, "e5", 0, CONSUMPTION)).toEqual({
        cheapestId: "near",
        nearestId: "near",
        volumeMl: 0,
        savingsCents: 0,
        detourIncluded: true,
      });
    });

    it.each([
      // 50 L tank, near 1 km at 1799, cheap 3 km at 1749: the detour (0.18 L against 0.55 L)
      // eats the price advantage of a small refill
      [25, "near", 0],
      [50, "cheap", 62],
      [80, "cheap", 138],
      [100, "cheap", 188],
    ] as const)("at %i %% of the tank the cheapest is %s with %i ct", (share, id, savings) => {
      const stations = [station("near", 1_000, 1799), station("cheap", 3_000, 1749)];
      expect(cheapestStation(stations, "e5", TANK_ML, CONSUMPTION, share)).toMatchObject({
        cheapestId: id,
        nearestId: "near",
        savingsCents: savings,
      });
    });

    describe("when the costs are equal", () => {
      // 10 L/100 km, 40 L: near 1.5 km at 1770 burns 390 ml, far 5 km at 1731 burns 1300 ml.
      // 1770 × 40 390 = 1731 × 41 300 = 71 490 300, so only the tie-break decides.
      const CONSUMPTION_10L = 10_000;
      const tied = [station("near", 1_500, 1770), station("far", 5_000, 1731)];

      it("takes the lower price, and saves nothing as the rounded totals are equal", () => {
        expect(cheapestStation(tied, "e5", TANK_ML, CONSUMPTION_10L)).toEqual({
          cheapestId: "far",
          nearestId: "near",
          volumeMl: 40_000,
          savingsCents: 0,
          detourIncluded: true,
        });
      });

      it("gives the same result for the reversed input", () => {
        const reversed = [...tied].reverse();
        expect(cheapestStation(reversed, "e5", TANK_ML, CONSUMPTION_10L)).toEqual(
          cheapestStation(tied, "e5", TANK_ML, CONSUMPTION_10L),
        );
      });

      it("takes the nearer station if cost and price are equal, whatever the id", () => {
        // 1000 m and 1001 m both burn 260 ml, so the cost is the same
        const stations = [station("a", 1_001, 1749), station("z", 1_000, 1749)];
        for (const input of [stations, [...stations].reverse()]) {
          expect(cheapestStation(input, "e5", TANK_ML, CONSUMPTION_10L)).toMatchObject({
            cheapestId: "z",
            nearestId: "z",
            savingsCents: 0,
          });
        }
      });

      it("takes the lowest id if cost, price and distance are equal", () => {
        const stations = [station("b", 1_000, 1749), station("a", 1_000, 1749)];
        for (const input of [stations, [...stations].reverse()]) {
          expect(cheapestStation(input, "e5", TANK_ML, CONSUMPTION_10L)?.cheapestId).toBe("a");
        }
      });
    });

    it("counts no detour for a station at distance 0", () => {
      // here 1799 × 40 000 = 7196 ct; cheap 1749 × 40 546 = 70 914 954 → 7091 ct
      const stations = [station("here", 0, 1799), station("cheap", 3_000, 1749)];
      expect(cheapestStation(stations, "e5", TANK_ML, CONSUMPTION)).toEqual({
        cheapestId: "cheap",
        nearestId: "here",
        volumeMl: 40_000,
        savingsCents: 105,
        detourIncluded: true,
      });
    });

    it("keeps the nearest as the cheapest if all stations are at distance 0", () => {
      const stations = [station("b", 0, 1749), station("a", 0, 1749), station("dear", 0, 1799)];
      expect(cheapestStation(stations, "e5", TANK_ML, CONSUMPTION)).toMatchObject({
        cheapestId: "a",
        nearestId: "a",
        savingsCents: 0,
      });
    });

    it("lets a far cheap station lose at 25 km, where the detour burns 4.55 L", () => {
      // near 1799 × 40 182 = 72 287 418; far 1749 × 44 550 = 77 917 950
      const stations = [station("near", 1_000, 1799), station("far", 25_000, 1749)];
      expect(cheapestStation(stations, "e5", TANK_ML, CONSUMPTION)).toMatchObject({
        cheapestId: "near",
        nearestId: "near",
        savingsCents: 0,
      });
    });

    it("lets a far station win at 25 km if it is cheap enough, with whole-cent savings", () => {
      // near 2099 × 40 182 = 84 342 018 → 8434 ct; far 1749 × 44 550 = 77 917 950 → 7792 ct
      const stations = [station("near", 1_000, 2099), station("far", 25_000, 1749)];
      expect(cheapestStation(stations, "e5", TANK_ML, CONSUMPTION)).toMatchObject({
        cheapestId: "far",
        nearestId: "near",
        savingsCents: 642,
      });
    });

    it("is null if no open station has a price", () => {
      const stations = [
        station("closed", 100, 1749, { isOpen: false }),
        station("none", 200, null),
      ];
      expect(cheapestStation(stations, "e5", TANK_ML, CONSUMPTION)).toBeNull();
    });

    it("ignores closed stations and stations without a price", () => {
      const stations = [
        station("closed", 100, 1599, { isOpen: false }),
        station("noPrice", 200, null),
        station("near", 1_000, 1799),
        station("cheap", 3_000, 1749),
      ];
      expect(cheapestStation(stations, "e5", TANK_ML, CONSUMPTION)).toMatchObject({
        cheapestId: "cheap",
        nearestId: "near",
        savingsCents: 138,
      });
    });
  });
});
