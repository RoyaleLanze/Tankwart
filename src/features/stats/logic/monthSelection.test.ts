import { isLatestMonth, shiftMonth } from "./monthSelection";

const TODAY = "2026-11-30";

describe("shiftMonth", () => {
  it("moves back across a year boundary", () => {
    expect(shiftMonth("2026-01", -1, TODAY)).toBe("2025-12");
  });

  it("moves forward up to today's month", () => {
    expect(shiftMonth("2026-09", 1, TODAY)).toBe("2026-10");
    expect(shiftMonth("2026-10", 1, TODAY)).toBe("2026-11");
  });

  it("does not pass today's month", () => {
    expect(shiftMonth("2026-11", 1, TODAY)).toBe("2026-11");
    expect(shiftMonth("2026-10", 5, TODAY)).toBe("2026-11");
  });
});

describe("isLatestMonth", () => {
  it("is true only for today's month", () => {
    expect(isLatestMonth("2026-11", TODAY)).toBe(true);
    expect(isLatestMonth("2026-10", TODAY)).toBe(false);
  });
});
