import { refueling } from "@/features/stats/__fixtures__/statsFixture";

import { historySections } from "./history";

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
});
