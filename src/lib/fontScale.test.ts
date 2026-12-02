import {
  HOME_KPI_STACK_SCALE,
  isHomeKpisStacked,
  isLargeFont,
  isStationsHeaderStacked,
  LARGE_FONT_SCALE,
  STATIONS_HEADER_STACK_SCALE,
} from "./fontScale";

describe("isLargeFont", () => {
  it("is false for the default and slightly larger scales", () => {
    expect(isLargeFont(1)).toBe(false);
    expect(isLargeFont(1.15)).toBe(false);
    expect(isLargeFont(1.149999976)).toBe(false);
  });

  it("is true from the threshold on", () => {
    expect(isLargeFont(LARGE_FONT_SCALE)).toBe(true);
    expect(isLargeFont(1.3)).toBe(true);
    expect(isLargeFont(2)).toBe(true);
  });
});

describe("isStationsHeaderStacked", () => {
  it("stacks earlier than the general threshold, but not at the default", () => {
    expect(STATIONS_HEADER_STACK_SCALE).toBeLessThan(LARGE_FONT_SCALE);
    expect(isStationsHeaderStacked(1)).toBe(false);
  });

  it("is true exactly at the threshold, false just below it", () => {
    expect(isStationsHeaderStacked(STATIONS_HEADER_STACK_SCALE)).toBe(true);
    expect(isStationsHeaderStacked(1.0999)).toBe(false);
  });

  it("is true for Android's float value of 1.15 and for 2", () => {
    expect(isStationsHeaderStacked(1.149999976)).toBe(true);
    expect(isStationsHeaderStacked(2)).toBe(true);
  });
});

describe("isHomeKpisStacked", () => {
  it("stacks earlier than the general threshold, but not at the default", () => {
    expect(HOME_KPI_STACK_SCALE).toBeLessThan(LARGE_FONT_SCALE);
    expect(isHomeKpisStacked(1)).toBe(false);
    expect(isHomeKpisStacked(1.0999)).toBe(false);
  });

  it("is true for Android's float value of 1.15 and above", () => {
    expect(isHomeKpisStacked(HOME_KPI_STACK_SCALE)).toBe(true);
    expect(isHomeKpisStacked(1.149999976)).toBe(true);
    expect(isHomeKpisStacked(2)).toBe(true);
  });
});
