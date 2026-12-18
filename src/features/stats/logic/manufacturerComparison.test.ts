import { compareWithManufacturer } from "./manufacturerComparison";

const MANUFACTURER = 5800;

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
    expect(compareWithManufacturer(6400, Number.POSITIVE_INFINITY)).toBeNull();
  });

  it("returns null for an average that is zero, negative or not finite", () => {
    expect(compareWithManufacturer(0, MANUFACTURER)).toBeNull();
    expect(compareWithManufacturer(-1, MANUFACTURER)).toBeNull();
    expect(compareWithManufacturer(Number.NaN, MANUFACTURER)).toBeNull();
  });

  it("is equal at exactly the manufacturer figure", () => {
    expect(compareWithManufacturer(5800, 5800)).toEqual({ kind: "equal", differenceMl: 0 });
  });

  it("is above when the vehicle uses more", () => {
    expect(compareWithManufacturer(6400, 5800)).toEqual({ kind: "above", differenceMl: 600 });
  });

  it("is below when the vehicle uses less", () => {
    expect(compareWithManufacturer(5400, 5800)).toEqual({ kind: "below", differenceMl: 400 });
  });

  it("counts a difference of exactly 100 ml as equal, on both sides", () => {
    expect(compareWithManufacturer(5900, 5800)).toEqual({ kind: "equal", differenceMl: 100 });
    expect(compareWithManufacturer(5700, 5800)).toEqual({ kind: "equal", differenceMl: 100 });
  });

  it("is above or below at a difference of 101 ml", () => {
    expect(compareWithManufacturer(5901, 5800)).toEqual({ kind: "above", differenceMl: 101 });
    expect(compareWithManufacturer(5699, 5800)).toEqual({ kind: "below", differenceMl: 101 });
  });

  it("rounds the difference to whole ml before it meets the tolerance, above", () => {
    expect(compareWithManufacturer(5900.4, 5800)?.kind).toBe("equal");
    expect(compareWithManufacturer(5900.6, 5800)).toEqual({ kind: "above", differenceMl: 101 });
  });

  it("rounds the difference to whole ml before it meets the tolerance, below", () => {
    expect(compareWithManufacturer(5699.6, 5800)?.kind).toBe("equal");
    expect(compareWithManufacturer(5699.4, 5800)).toEqual({ kind: "below", differenceMl: 101 });
  });

  it("is not thrown off by floating point noise at the border", () => {
    expect(compareWithManufacturer(5900.000000001, 5800)?.kind).toBe("equal");
    expect(compareWithManufacturer(5699.999999999, 5800)?.kind).toBe("equal");
  });

  it("treats a manufacturer figure of -0 like zero", () => {
    expect(compareWithManufacturer(6400, -0)).toBeNull();
  });

  it("compares with a manufacturer figure far below one liter", () => {
    expect(compareWithManufacturer(6400, 0.4)).toEqual({ kind: "above", differenceMl: 6400 });
    expect(compareWithManufacturer(0.4, 0.4)).toEqual({ kind: "equal", differenceMl: 0 });
  });

  it("keeps the whole difference for very large figures", () => {
    expect(compareWithManufacturer(1_006_400, 1_000_000)).toEqual({
      kind: "above",
      differenceMl: 6400,
    });
  });
});
