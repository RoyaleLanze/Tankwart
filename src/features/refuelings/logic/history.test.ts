import { refueling } from "@/features/stats/__fixtures__/statsFixture";
import { formatEuro } from "@/lib/format";

import {
  findEntry,
  historySections,
  isLastEntry,
  latestEntries,
  withFailedEntries,
} from "./history";

const INITIAL_KM = 9_000;

describe("historySections", () => {
  it("returns no sections without refuelings", () => {
    expect(historySections([], INITIAL_KM)).toEqual([]);
  });

  it("puts one month into one section with count, liters and euros", () => {
    const sections = historySections(
      [
        refueling({ id: "a", refueledOn: "2026-11-03", odometerKm: 10_000, totalCents: 7_000 }),
        refueling({ id: "b", refueledOn: "2026-11-20", odometerKm: 10_500, totalCents: 6_500 }),
      ],
      INITIAL_KM,
    );
    expect(sections).toHaveLength(1);
    expect(sections[0].month).toBe("2026-11");
    expect(sections[0].stats).toMatchObject({
      refuelingCount: 2,
      volumeMl: 80_000,
      totalCents: 13_500,
    });
  });

  it("orders months and entries newest first, whatever the input order", () => {
    const sections = historySections(
      [
        refueling({ id: "nov", refueledOn: "2026-11-02", odometerKm: 10_800 }),
        refueling({ id: "oct1", refueledOn: "2026-10-05", odometerKm: 10_000 }),
        refueling({ id: "oct2", refueledOn: "2026-10-25", odometerKm: 10_400 }),
      ],
      INITIAL_KM,
    );
    expect(sections.map((section) => section.month)).toEqual(["2026-11", "2026-10"]);
    expect(sections[1].data.map((entry) => entry.refueling.id)).toEqual(["oct2", "oct1"]);
  });

  it("keeps the last and the first day of a month in their own months", () => {
    const sections = historySections(
      [
        refueling({ id: "dec", refueledOn: "2026-12-01", odometerKm: 10_400 }),
        refueling({ id: "nov", refueledOn: "2026-11-30", odometerKm: 10_000 }),
      ],
      INITIAL_KM,
    );
    expect(sections.map((section) => section.month)).toEqual(["2026-12", "2026-11"]);
  });

  it("orders the same day by odometer, the higher one first", () => {
    const [section] = historySections(
      [
        refueling({ id: "low", refueledOn: "2026-11-10", odometerKm: 10_000 }),
        refueling({ id: "high", refueledOn: "2026-11-10", odometerKm: 10_050 }),
      ],
      INITIAL_KM,
    );
    expect(section.data.map((entry) => entry.refueling.id)).toEqual(["high", "low"]);
  });

  it("orders entries with the same date and odometer by id, whatever the input order", () => {
    const a = refueling({ id: "a", refueledOn: "2026-11-10", odometerKm: 10_000 });
    const b = refueling({ id: "b", refueledOn: "2026-11-10", odometerKm: 10_000 });
    const c = refueling({ id: "c", refueledOn: "2026-11-10", odometerKm: 10_000 });
    for (const input of [
      [a, b, c],
      [c, b, a],
      [b, c, a],
    ]) {
      const [section] = historySections(input, INITIAL_KM);
      // Oldest first by id (a, b, c), so the list shows the newest, the highest id, on top.
      expect(section.data.map((entry) => entry.refueling.id)).toEqual(["c", "b", "a"]);
    }
  });

  it("sums totalCents of odd amounts exactly, without rounding errors", () => {
    const [section] = historySections(
      [
        refueling({ refueledOn: "2026-11-01", odometerKm: 10_000, totalCents: 7_211 }),
        refueling({ refueledOn: "2026-11-02", odometerKm: 10_400, totalCents: 7_199 }),
        refueling({ refueledOn: "2026-11-03", odometerKm: 10_800, totalCents: 1 }),
      ],
      INITIAL_KM,
    );
    expect(section.stats.totalCents).toBe(14_411);
    expect(formatEuro(section.stats.totalCents)).toBe(`144,11${String.fromCharCode(0xa0)}€`);
  });

  it("sums many small amounts per month separately", () => {
    const small = Array.from({ length: 30 }, (_, day) =>
      refueling({
        refueledOn: `2026-11-${String(day + 1).padStart(2, "0")}`,
        odometerKm: 10_000 + day * 10,
        totalCents: 3_333,
      }),
    );
    const [november] = historySections(
      [...small, refueling({ refueledOn: "2026-10-31", odometerKm: 9_990, totalCents: 1_999 })],
      INITIAL_KM,
    );
    expect(november.stats.totalCents).toBe(99_990);
  });

  it("throws for an entry whose date is not an ISO date instead of hiding it in a month", () => {
    const broken = refueling({ refueledOn: "25.11.2026", odometerKm: 10_000 });
    expect(() => historySections([broken], INITIAL_KM)).toThrow("Expected YYYY-MM-DD");
  });

  it("adds no section for a month without refuelings", () => {
    const sections = historySections(
      [
        refueling({ refueledOn: "2026-09-10", odometerKm: 10_000 }),
        refueling({ refueledOn: "2026-11-10", odometerKm: 10_500 }),
      ],
      INITIAL_KM,
    );
    expect(sections.map((section) => section.month)).toEqual(["2026-11", "2026-09"]);
  });

  it("marks consumption: start, partial, interval with a missed refueling and counted", () => {
    const [section] = historySections(
      [
        refueling({ id: "first", refueledOn: "2026-11-01", odometerKm: 10_000 }),
        refueling({ id: "part", refueledOn: "2026-11-05", odometerKm: 10_200, isFullTank: false }),
        refueling({
          id: "gap",
          refueledOn: "2026-11-10",
          odometerKm: 10_500,
          previousMissed: true,
        }),
        refueling({ id: "ok", refueledOn: "2026-11-15", odometerKm: 11_000 }),
      ],
      INITIAL_KM,
    );
    const kinds = Object.fromEntries(
      section.data.map((entry) => [entry.refueling.id, entry.consumption?.kind]),
    );
    expect(kinds).toEqual({ first: "start", part: "partial", gap: "notCounted", ok: "interval" });
  });

  it("counts a refueling into its own month, not into the month of its interval", () => {
    const sections = historySections(
      [
        refueling({ id: "oct", refueledOn: "2026-10-28", odometerKm: 10_000 }),
        refueling({ id: "nov", refueledOn: "2026-11-02", odometerKm: 10_600 }),
      ],
      INITIAL_KM,
    );
    expect(sections[0].stats.refuelingCount).toBe(1);
    expect(sections[1].stats.refuelingCount).toBe(1);
  });

  it("orders across the year boundary, 2027-01 before 2026-12", () => {
    const sections = historySections(
      [
        refueling({ refueledOn: "2026-12-30", odometerKm: 10_000 }),
        refueling({ refueledOn: "2027-01-02", odometerKm: 10_500 }),
      ],
      INITIAL_KM,
    );
    expect(sections.map((section) => section.month)).toEqual(["2027-01", "2026-12"]);
  });

  it("counts an interval into the month of the refueling that closes it", () => {
    const sections = historySections(
      [
        refueling({ refueledOn: "2026-10-20", odometerKm: 10_000 }),
        refueling({
          refueledOn: "2026-11-05",
          odometerKm: 10_300,
          volumeMl: 20_000,
          isFullTank: false,
        }),
        refueling({ refueledOn: "2026-11-25", odometerKm: 10_600, volumeMl: 40_000 }),
      ],
      INITIAL_KM,
    );
    const [november, october] = sections;
    // 60 L over 600 km, although the interval starts in October.
    expect(november.stats).toMatchObject({ consumptionMlPer100Km: 10_000, distanceKm: 600 });
    expect(october.stats).toMatchObject({ consumptionMlPer100Km: null, distanceKm: 1_000 });
  });

  it("keeps the values of an interval entry, and a single refueling is only the start", () => {
    const [section] = historySections(
      [
        refueling({ id: "a", refueledOn: "2026-11-01", odometerKm: 10_000 }),
        refueling({ id: "b", refueledOn: "2026-11-10", odometerKm: 10_500, volumeMl: 35_000 }),
      ],
      INITIAL_KM,
    );
    expect(section.data[0].consumption).toEqual({
      kind: "interval",
      mlPer100Km: 7_000,
      volumeMl: 35_000,
      distanceKm: 500,
    });

    const [single] = historySections([refueling({ refueledOn: "2026-11-01" })], INITIAL_KM);
    expect(single.data[0].consumption).toEqual({ kind: "start" });
    expect(single.stats.consumptionMlPer100Km).toBeNull();
  });

  it("keeps the input objects with their extra fields and does not reorder the input", () => {
    const newest = {
      ...refueling({ refueledOn: "2026-11-20", odometerKm: 10_500 }),
      stationName: "Shell",
    };
    const oldest = {
      ...refueling({ refueledOn: "2026-10-05", odometerKm: 10_000 }),
      stationName: "Aral",
    };
    const input = [newest, oldest];

    const sections = historySections(input, INITIAL_KM);

    expect(sections[0].data[0].refueling).toBe(newest);
    expect(sections[0].data[0].refueling.stationName).toBe("Shell");
    expect(input).toEqual([newest, oldest]);
    expect(input[0]).toBe(newest);
  });
});

describe("findEntry", () => {
  const sections = historySections(
    [
      refueling({ id: "start", refueledOn: "2026-09-01", odometerKm: 10_000 }),
      refueling({ id: "partial", refueledOn: "2026-10-05", odometerKm: 10_300, isFullTank: false }),
      refueling({
        id: "skipped",
        refueledOn: "2026-10-20",
        odometerKm: 10_600,
        previousMissed: true,
      }),
      refueling({ id: "nov1", refueledOn: "2026-11-02", odometerKm: 11_000 }),
      refueling({ id: "nov2", refueledOn: "2026-11-20", odometerKm: 11_500 }),
    ],
    INITIAL_KM,
  );

  it.each([
    ["start", "start"],
    ["partial", "partial"],
    ["skipped", "notCounted"],
    ["nov1", "interval"],
    ["nov2", "interval"],
  ])("finds %s with consumption kind %s", (id, kind) => {
    const entry = findEntry(sections, id);
    expect(entry?.refueling.id).toBe(id);
    expect(entry?.consumption?.kind).toBe(kind);
  });

  it("returns undefined for an unknown id and for no sections", () => {
    expect(findEntry(sections, "gone")).toBeUndefined();
    expect(findEntry([], "start")).toBeUndefined();
  });
});

describe("isLastEntry", () => {
  const sections = historySections(
    [
      refueling({ id: "nov", refueledOn: "2026-11-02", odometerKm: 10_800 }),
      refueling({ id: "oct1", refueledOn: "2026-10-05", odometerKm: 10_000 }),
      refueling({ id: "oct2", refueledOn: "2026-10-25", odometerKm: 10_400 }),
    ],
    INITIAL_KM,
  );

  it("is true only for the last entry of the last section", () => {
    const flags = sections.flatMap((section) =>
      section.data.map((_, index) => isLastEntry(sections, section, index)),
    );
    expect(flags).toEqual([false, false, true]);
  });

  it("does not end the line at the last entry of an earlier month", () => {
    expect(isLastEntry(sections, sections[0], sections[0].data.length - 1)).toBe(false);
  });
});

describe("latestEntries", () => {
  const sections = historySections(
    [
      refueling({ id: "oct", refueledOn: "2026-10-05", odometerKm: 10_000 }),
      refueling({ id: "nov1", refueledOn: "2026-11-02", odometerKm: 10_400 }),
      refueling({ id: "nov2", refueledOn: "2026-11-20", odometerKm: 10_800 }),
    ],
    INITIAL_KM,
  );

  it("takes the newest entries across the month boundary", () => {
    expect(latestEntries(sections, 3).map((entry) => entry.refueling.id)).toEqual([
      "nov2",
      "nov1",
      "oct",
    ]);
    expect(latestEntries(sections, 2).map((entry) => entry.refueling.id)).toEqual(["nov2", "nov1"]);
  });

  it("puts the higher odometer reading first on the same day", () => {
    const sameDay = historySections(
      [
        refueling({ id: "morning", refueledOn: "2026-11-20", odometerKm: 10_800 }),
        refueling({ id: "evening", refueledOn: "2026-11-20", odometerKm: 10_950 }),
        refueling({ id: "earlier", refueledOn: "2026-11-02", odometerKm: 10_400 }),
      ],
      INITIAL_KM,
    );
    expect(latestEntries(sameDay, 2).map((entry) => entry.refueling.id)).toEqual([
      "evening",
      "morning",
    ]);
  });

  it("returns all entries when the count equals the number of entries", () => {
    expect(latestEntries(sections, 3).map((entry) => entry.refueling.id)).toEqual([
      "nov2",
      "nov1",
      "oct",
    ]);
  });

  it("returns the only entry of a single-entry history", () => {
    const single = historySections(
      [refueling({ id: "solo", refueledOn: "2026-11-02", odometerKm: 10_400 })],
      INITIAL_KM,
    );
    expect(latestEntries(single, 2).map((entry) => entry.refueling.id)).toEqual(["solo"]);
  });

  it("returns nothing for a count of zero or less", () => {
    expect(latestEntries(sections, 0)).toEqual([]);
    expect(latestEntries(sections, -1)).toEqual([]);
  });

  it("returns fewer entries when the history is shorter, and none for an empty one", () => {
    expect(latestEntries(sections, 10)).toHaveLength(3);
    expect(latestEntries([], 2)).toEqual([]);
  });
});

describe("withFailedEntries", () => {
  const sections = historySections(
    [
      refueling({ id: "nov", refueledOn: "2026-11-20", odometerKm: 10_500 }),
      refueling({ id: "oct", refueledOn: "2026-10-10", odometerKm: 10_000 }),
    ],
    INITIAL_KM,
  );
  const failedNov = refueling({ id: "fNov", refueledOn: "2026-11-25", odometerKm: 10_900 });
  const failedSep = refueling({ id: "fSep", refueledOn: "2026-09-01", odometerKm: 9_500 });

  it("returns the sections themselves without failed ones", () => {
    expect(withFailedEntries(sections, [])).toBe(sections);
  });

  it("adds a row that counts in no figure and has no consumption", () => {
    const [nov] = withFailedEntries(sections, [failedNov]);
    expect(nov.data.map((entry) => entry.refueling.id)).toEqual(["fNov", "nov"]);
    expect(nov.stats).toBe(sections[0].stats);
    expect(nov.data[0]).toMatchObject({ distanceKm: 0, consumption: undefined });
  });

  it("gives a month with only failed ones a section with empty figures, in month order", () => {
    const result = withFailedEntries(sections, [failedSep]);
    expect(result.map((section) => section.month)).toEqual(["2026-11", "2026-10", "2026-09"]);
    expect(result[2].stats).toMatchObject({ refuelingCount: 0, totalCents: 0 });
  });

  it("throws for a failed refueling with an invalid date", () => {
    const broken = refueling({ id: "bad", refueledOn: "2026-13-01" });
    expect(() => withFailedEntries(sections, [broken])).toThrow("Expected YYYY-MM-DD");
  });
});
