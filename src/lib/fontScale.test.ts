import { isLargeFont, LARGE_FONT_SCALE } from "./fontScale";

describe("isLargeFont", () => {
  it("is false for the default and slightly larger scales", () => {
    expect(isLargeFont(1)).toBe(false);
    expect(isLargeFont(1.15)).toBe(false);
  });

  it("is true from the threshold on", () => {
    expect(isLargeFont(LARGE_FONT_SCALE)).toBe(true);
    expect(isLargeFont(1.3)).toBe(true);
    expect(isLargeFont(2)).toBe(true);
  });
});
