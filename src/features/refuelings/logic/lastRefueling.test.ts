import type { ConsumptionInput } from "./consumption";
import { lastRefueling } from "./lastRefueling";

function refueling(overrides: Partial<ConsumptionInput>): ConsumptionInput {
  return {
    id: "a",
    refueledOn: "2026-11-10",
    odometerKm: 10_000,
    volumeMl: 40_000,
    isFullTank: true,
    previousMissed: false,
    ...overrides,
  };
}

describe("lastRefueling", () => {
  it("returns undefined without refuelings", () => {
    expect(lastRefueling([])).toBeUndefined();
  });

  it("returns the only refueling", () => {
    const only = refueling({ id: "only" });
    expect(lastRefueling([only])).toBe(only);
  });

  it("returns the latest date regardless of the input order", () => {
    const old = refueling({ id: "old", refueledOn: "2026-10-01", odometerKm: 9_000 });
    const latest = refueling({ id: "latest", refueledOn: "2026-11-20", odometerKm: 10_500 });
    const middle = refueling({ id: "middle", refueledOn: "2026-11-05", odometerKm: 9_800 });
    expect(lastRefueling([middle, latest, old])).toBe(latest);
    expect(lastRefueling([old, middle, latest])).toBe(latest);
  });

  it("takes the higher odometer reading among several on the same day", () => {
    const morning = refueling({ id: "z", refueledOn: "2026-11-20", odometerKm: 10_000 });
    const evening = refueling({ id: "a", refueledOn: "2026-11-20", odometerKm: 10_300 });
    expect(lastRefueling([evening, morning])).toBe(evening);
    expect(lastRefueling([morning, evening])).toBe(evening);
  });

  it("falls back to the id only for identical day and odometer", () => {
    const first = refueling({ id: "a" });
    const second = refueling({ id: "b" });
    expect(lastRefueling([second, first])).toBe(second);
  });

  it("does not change the input array", () => {
    const list = [refueling({ id: "b", refueledOn: "2026-11-20" }), refueling({ id: "a" })];
    lastRefueling(list);
    expect(list.map((item) => item.id)).toEqual(["b", "a"]);
  });
});
