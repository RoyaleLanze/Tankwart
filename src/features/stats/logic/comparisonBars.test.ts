import { barWidthRatio } from "./comparisonBars";

describe("barWidthRatio", () => {
  it("fills the track for the largest amount and scales the other", () => {
    expect(barWidthRatio(6762, 6762)).toBe(1);
    expect(barWidthRatio(3381, 6762)).toBe(0.5);
  });

  it("is empty for an amount of 0", () => {
    expect(barWidthRatio(0, 6762)).toBe(0);
  });

  it("is empty when nothing can be compared", () => {
    expect(barWidthRatio(0, 0)).toBe(0);
    expect(barWidthRatio(100, 0)).toBe(0);
    expect(barWidthRatio(100, -5)).toBe(0);
    expect(barWidthRatio(Number.NaN, 100)).toBe(0);
    expect(barWidthRatio(100, Number.POSITIVE_INFINITY)).toBe(0);
  });

  it("is empty for non-finite values on either side", () => {
    expect(barWidthRatio(Number.POSITIVE_INFINITY, 100)).toBe(0);
    expect(barWidthRatio(Number.NEGATIVE_INFINITY, 100)).toBe(0);
    expect(barWidthRatio(100, Number.NaN)).toBe(0);
    expect(barWidthRatio(Number.NaN, Number.NaN)).toBe(0);
  });

  it("fills the track when both months are equal", () => {
    expect(barWidthRatio(1, 1)).toBe(1);
    expect(barWidthRatio(5000, 5000)).toBe(1);
  });

  it("clamps an amount of three times the maximum to the full track", () => {
    expect(barWidthRatio(300, 100)).toBe(1);
  });

  it("never leaves the track", () => {
    expect(barWidthRatio(200, 100)).toBe(1);
    expect(barWidthRatio(-50, 100)).toBe(0);
  });
});
