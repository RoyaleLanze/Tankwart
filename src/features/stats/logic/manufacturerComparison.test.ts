import {
  compareWithManufacturer,
  MANUFACTURER_EQUAL_TOLERANCE_ML,
} from "./manufacturerComparison";

const MANUFACTURER = 5800;
const EDGE = MANUFACTURER_EQUAL_TOLERANCE_ML;

describe("compareWithManufacturer", () => {
  it("returns null without an average", () => {
    expect(compareWithManufacturer(null, MANUFACTURER)).toBeNull();
  });

  it("returns null without a manufacturer figure", () => {
    expect(compareWithManufacturer(6400, null)).toBeNull();
  });

  it("returns null for a manufacturer figure that is zero, negative or not finite", () => {
    expect(compareWithManufacturer(6400, 0)).toBeNull();
    expect(compareWithManufacturer(6400, -1)).toBeNull();
    expect(compareWithManufacturer(Number.NaN, MANUFACTURER)).toBeNull();
    expect(compareWithManufacturer(6400, Number.POSITIVE_INFINITY)).toBeNull();
  });

  it("is equal at exactly the manufacturer figure", () => {
    expect(compareWithManufacturer(MANUFACTURER, MANUFACTURER)).toEqual({
      kind: "equal",
      differenceMl: 0,
    });
  });

  it("is above when the vehicle uses more", () => {
    expect(compareWithManufacturer(6400, MANUFACTURER)).toEqual({
      kind: "above",
      differenceMl: 600,
    });
  });

  it("is below when the vehicle uses less", () => {
    expect(compareWithManufacturer(5400, MANUFACTURER)).toEqual({
      kind: "below",
      differenceMl: 400,
    });
  });

  it("counts the tolerance border itself as equal, on both sides", () => {
    expect(compareWithManufacturer(MANUFACTURER + EDGE, MANUFACTURER)?.kind).toBe("equal");
    expect(compareWithManufacturer(MANUFACTURER - EDGE, MANUFACTURER)?.kind).toBe("equal");
  });

  it("is above or below one ml beyond the tolerance", () => {
    expect(compareWithManufacturer(MANUFACTURER + EDGE + 1, MANUFACTURER)?.kind).toBe("above");
    expect(compareWithManufacturer(MANUFACTURER - EDGE - 1, MANUFACTURER)?.kind).toBe("below");
  });

  it("rounds the difference to whole ml before it meets the tolerance", () => {
    expect(compareWithManufacturer(MANUFACTURER + EDGE + 0.4, MANUFACTURER)?.kind).toBe("equal");
    expect(compareWithManufacturer(MANUFACTURER + EDGE + 0.6, MANUFACTURER)).toEqual({
      kind: "above",
      differenceMl: EDGE + 1,
    });
  });
});
