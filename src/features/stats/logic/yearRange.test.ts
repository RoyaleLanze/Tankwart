import { canShiftYear, firstRefuelingYear, shiftYear, yearRange } from "./yearRange";

describe("firstRefuelingYear", () => {
  it("is the year of the oldest refueling, whatever the order", () => {
    const refuelings = [
      { refueledOn: "2026-03-01" },
      { refueledOn: "2024-12-31" },
      { refueledOn: "2025-01-01" },
    ];
    expect(firstRefuelingYear(refuelings)).toBe(2024);
  });

  it("is undefined without refuelings", () => {
    expect(firstRefuelingYear([])).toBeUndefined();
  });
});

describe("yearRange", () => {
  it("runs from the first refueling to the current year", () => {
    expect(yearRange(2024, 2026)).toEqual({ first: 2024, last: 2026 });
  });

  it("is only the current year without refuelings", () => {
    expect(yearRange(undefined, 2026)).toEqual({ first: 2026, last: 2026 });
  });

  it("does not start after the current year", () => {
    expect(yearRange(2027, 2026)).toEqual({ first: 2026, last: 2026 });
  });
});

describe("shiftYear and canShiftYear", () => {
  const range = { first: 2025, last: 2026 };

  it("moves within the range", () => {
    expect(shiftYear(2026, -1, range)).toBe(2025);
    expect(shiftYear(2025, 1, range)).toBe(2026);
    expect(canShiftYear(2026, -1, range)).toBe(true);
    expect(canShiftYear(2025, 1, range)).toBe(true);
  });

  it("stops at both ends", () => {
    expect(shiftYear(2025, -1, range)).toBe(2025);
    expect(shiftYear(2026, 1, range)).toBe(2026);
    expect(canShiftYear(2025, -1, range)).toBe(false);
    expect(canShiftYear(2026, 1, range)).toBe(false);
  });

  it("cannot move in a single-year range", () => {
    const single = { first: 2026, last: 2026 };
    expect(canShiftYear(2026, -1, single)).toBe(false);
    expect(canShiftYear(2026, 1, single)).toBe(false);
  });
});
