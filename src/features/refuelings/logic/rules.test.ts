import { MAX_DB_INTEGER } from "@/lib/units";

import {
  distanceWarning,
  maxVolumeMl,
  minTankCapacityMl,
  odometerError,
  withoutRefueling,
  type RefuelingContext,
} from "./rules";

const FORM_ID = "11111111-1111-4111-8111-111111111111";
const saved = { id: FORM_ID, refueledOn: "2026-11-20", odometerKm: 84_500 };
const other = {
  id: "22222222-2222-4222-8222-222222222222",
  refueledOn: "2026-11-10",
  odometerKm: 84_000,
};

type Row = { id: string; refueledOn: string; odometerKm: number };

function contextWith(refuelings: readonly Row[]): RefuelingContext {
  return {
    today: () => "2026-11-25",
    tankCapacityMl: 50_000,
    initialOdometerKm: 80_000,
    otherRefuelings: withoutRefueling(refuelings, FORM_ID),
  };
}

describe("withoutRefueling", () => {
  it("drops the row with the given id and keeps the others", () => {
    expect(withoutRefueling([saved, other], FORM_ID)).toEqual([other]);
  });

  it("returns everything if no row has the id", () => {
    expect(withoutRefueling([other], FORM_ID)).toEqual([other]);
  });

  it("returns an empty list for an empty list", () => {
    expect(withoutRefueling([], FORM_ID)).toEqual([]);
  });

  it("drops every row that has the id", () => {
    const duplicate = { ...saved, odometerKm: 90_000 };
    expect(withoutRefueling([saved, other, duplicate], FORM_ID)).toEqual([other]);
  });

  it("does not mutate the input and keeps the order", () => {
    const third = { ...other, id: "33333333-3333-4333-8333-333333333333" };
    const input = [other, saved, third];
    const result = withoutRefueling(input, FORM_ID);
    expect(input).toEqual([other, saved, third]);
    expect(result).toEqual([other, third]);
  });

  it("keeps the same objects, including extra fields", () => {
    const withExtra = { ...other, stationName: "Aral" };
    const rows: (Row & { stationName?: string })[] = [saved, withExtra];
    const [kept] = withoutRefueling(rows, FORM_ID);
    expect(kept).toBe(withExtra);
    expect(kept.stationName).toBe("Aral");
  });
});

describe("retry after a lost save response", () => {
  it("does not report the already saved row (same day, same odometer) as duplicate", () => {
    const context = contextWith([saved, other]);
    expect(odometerError(saved.odometerKm, saved.refueledOn, context)).toBeNull();
  });

  it("does not report the saved row as neighbour (later date, same odometer)", () => {
    const context = contextWith([saved, other]);
    expect(odometerError(saved.odometerKm, "2026-11-21", context)).toBeNull();
  });

  it("would take the saved row as previous neighbour if it were not removed from the context", () => {
    const context: RefuelingContext = { ...contextWith([]), otherRefuelings: [saved, other] };
    expect(odometerError(saved.odometerKm, "2026-11-21", context)).toMatchObject({
      code: "odometerNotAbovePrevious",
      minKm: saved.odometerKm,
    });
  });

  it("still rejects the same reading from a different row on the same day", () => {
    const clash = { ...other, refueledOn: saved.refueledOn, odometerKm: saved.odometerKm };
    const context = contextWith([clash]);
    expect(odometerError(saved.odometerKm, saved.refueledOn, context)).toEqual({
      code: "odometerDuplicateSameDay",
    });
  });

  it("does not report the saved row as neighbour (new date earlier, same odometer)", () => {
    const context = contextWith([saved, other]);
    expect(odometerError(saved.odometerKm, "2026-11-19", context)).toBeNull();
  });

  it("would report the saved row as duplicate if it were not removed from the context", () => {
    const context: RefuelingContext = { ...contextWith([]), otherRefuelings: [saved, other] };
    expect(odometerError(saved.odometerKm, saved.refueledOn, context)).toEqual({
      code: "odometerDuplicateSameDay",
    });
  });

  it("keeps the error when a different row clashes next to the saved row", () => {
    const clash = {
      id: "44444444-4444-4444-8444-444444444444",
      refueledOn: saved.refueledOn,
      odometerKm: saved.odometerKm,
    };
    const context = contextWith([saved, clash, other]);
    expect(odometerError(saved.odometerKm, saved.refueledOn, context)).toEqual({
      code: "odometerDuplicateSameDay",
    });
  });
});

describe("odometer bounds of a neighbour error", () => {
  const earlier = { id: "e", refueledOn: "2026-10-01", odometerKm: 81_000 };
  const later = { id: "l", refueledOn: "2026-10-20", odometerKm: 82_000 };
  const check = (km: number, rows: readonly Row[]) =>
    odometerError(km, "2026-10-10", contextWith(rows));

  it("names only the lower bound if there is no later refueling", () => {
    expect(check(81_000, [earlier])).toStrictEqual({
      code: "odometerNotAbovePrevious",
      minKm: 81_000,
    });
  });

  it("names only the upper bound if there is no earlier refueling", () => {
    expect(check(82_000, [later])).toStrictEqual({ code: "odometerNotBelowNext", maxKm: 82_000 });
  });

  it("names both bounds if the odometer has neighbours on both sides", () => {
    const both = { minKm: 81_000, maxKm: 82_000 };
    expect(check(81_000, [earlier, later])).toStrictEqual({
      code: "odometerNotAbovePrevious",
      ...both,
    });
    expect(check(82_000, [earlier, later])).toStrictEqual({
      code: "odometerNotBelowNext",
      ...both,
    });
  });

  it("accepts the readings one km inside the bounds", () => {
    expect(check(81_001, [earlier, later])).toBeNull();
    expect(check(81_999, [earlier, later])).toBeNull();
  });

  it("uses the tightest neighbours, whatever the order of the input", () => {
    const older = { id: "o", refueledOn: "2026-09-01", odometerKm: 79_000 };
    const newer = { id: "n", refueledOn: "2026-11-01", odometerKm: 83_000 };
    expect(check(80_500, [newer, earlier, older, later])).toMatchObject({
      minKm: 81_000,
      maxKm: 82_000,
    });
  });

  it("takes the highest reading before and the lowest after, not the nearest date", () => {
    const nearestEarlier = { id: "a", refueledOn: "2026-10-09", odometerKm: 80_900 };
    const nearestLater = { id: "b", refueledOn: "2026-10-11", odometerKm: 82_100 };
    const rows = [nearestLater, earlier, nearestEarlier, later];
    expect(check(80_001, rows)).toMatchObject({ minKm: 81_000, maxKm: 82_000 });
  });

  it("names a bound of 0 km", () => {
    const start = { id: "z", refueledOn: "2026-10-01", odometerKm: 0 };
    const context = { ...contextWith([start]), initialOdometerKm: 0 };
    expect(odometerError(0, "2026-10-10", context)).toStrictEqual({
      code: "odometerNotAbovePrevious",
      minKm: 0,
    });
  });

  it.each([
    ["the later reading is lower", 82_000, 81_000],
    ["the readings are equal", 81_000, 81_000],
    ["no whole km fits between them", 81_000, 81_001],
  ])("names no bounds if %s", (_name, before, after) => {
    const rows = [
      { ...earlier, odometerKm: before },
      { ...later, odometerKm: after },
    ];
    expect(check(before, rows)).toStrictEqual({ code: "odometerNotAbovePrevious" });
  });

  it("still names the bounds if exactly one whole km fits between them", () => {
    const rows = [earlier, { ...later, odometerKm: 81_002 }];
    expect(check(81_000, rows)).toStrictEqual({
      code: "odometerNotAbovePrevious",
      minKm: 81_000,
      maxKm: 81_002,
    });
  });

  it("sets no bound from a refueling on the same day", () => {
    const sameDay = { id: "s", refueledOn: "2026-10-10", odometerKm: 81_500 };
    expect(check(81_000, [earlier, sameDay])).toStrictEqual({
      code: "odometerNotAbovePrevious",
      minKm: 81_000,
    });
  });
});

describe("editing a refueling in the history", () => {
  const a = { id: "a", refueledOn: "2026-10-01", odometerKm: 80_500 };
  const b = { id: "b", refueledOn: "2026-10-10", odometerKm: 81_000 };
  const c = { id: "c", refueledOn: "2026-10-20", odometerKm: 81_500 };

  /** Context for editing the row with this id: all others, without the edited one. */
  function editing(id: string): RefuelingContext {
    return contextWith([a, b, c].map((row) => ({ ...row, id: row.id === id ? FORM_ID : row.id })));
  }

  it("allows the middle row an odometer between its neighbours", () => {
    expect(odometerError(81_200, b.refueledOn, editing("b"))).toBeNull();
  });

  it("allows the middle row to keep its own odometer", () => {
    expect(odometerError(b.odometerKm, b.refueledOn, editing("b"))).toBeNull();
  });

  it("rejects a date after the next row if the odometer stays", () => {
    expect(odometerError(b.odometerKm, "2026-10-21", editing("b"))).toEqual({
      code: "odometerNotAbovePrevious",
      minKm: c.odometerKm,
    });
  });

  it("rejects an odometer that is not above the previous row", () => {
    expect(odometerError(a.odometerKm, b.refueledOn, editing("b"))).toEqual({
      code: "odometerNotAbovePrevious",
      minKm: a.odometerKm,
      maxKm: c.odometerKm,
    });
  });

  it("rejects an odometer that is not below the next row", () => {
    expect(odometerError(c.odometerKm, b.refueledOn, editing("b"))).toEqual({
      code: "odometerNotBelowNext",
      minKm: a.odometerKm,
      maxKm: c.odometerKm,
    });
  });

  it("checks the oldest row against the initial odometer, not against a previous row", () => {
    const context = editing("a");
    expect(odometerError(79_999, a.refueledOn, context)).toEqual({ code: "odometerBelowInitial" });
    expect(odometerError(80_000, a.refueledOn, context)).toBeNull();
  });

  it("gives the oldest row no distance warning, as it has no lower row", () => {
    expect(distanceWarning(80_000, editing("a"))).toBeNull();
  });

  it("measures the distance against the next lower other row at exactly 2,000 km", () => {
    // Editing c: the lower rows are a and b, the next lower one is b (81,000).
    expect(distanceWarning(83_000, editing("c"))).toBeNull();
    expect(distanceWarning(83_001, editing("c"))).toBe("distanceUnusuallyLarge");
  });

  it("does not measure against the edited row's own stored odometer", () => {
    // c is stored at 81,500; against that, 83,001 would be only 1,501 km away and not warn.
    expect(distanceWarning(83_001, editing("c"))).toBe("distanceUnusuallyLarge");
  });
});

describe("minTankCapacityMl", () => {
  it.each([
    [55_000, 50_000],
    [55_001, 50_001],
    [1, 1],
    [2, 2],
    [10, 10],
    [11, 10],
    [12, 11],
    [0, 0],
    [MAX_DB_INTEGER, 1_952_257_861],
  ])("a refueling of %i ml needs a tank of at least %i ml", (volumeMl, expected) => {
    expect(minTankCapacityMl(volumeMl)).toBe(expected);
  });

  // The inverse of maxVolumeMl: the smallest tank that accepts the volume, nothing smaller.
  it("is the smallest tank that accepts the volume, for a range of volumes", () => {
    for (let volumeMl = 1; volumeMl <= 200_000; volumeMl += 7) {
      const tankMl = minTankCapacityMl(volumeMl);
      expect(maxVolumeMl(tankMl)).toBeGreaterThanOrEqual(volumeMl);
      expect(maxVolumeMl(tankMl - 1)).toBeLessThan(volumeMl);
    }
  });

  it("is exact for multiples of 11, where 110 % hits a whole ml", () => {
    for (let k = 1; k <= 1000; k++) {
      expect(minTankCapacityMl(11 * k)).toBe(10 * k);
      expect(maxVolumeMl(10 * k)).toBe(11 * k);
    }
  });
});
