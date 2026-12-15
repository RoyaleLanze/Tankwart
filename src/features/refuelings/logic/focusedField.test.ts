import { focusAfter } from "./focusedField";

describe("focusAfter", () => {
  it("focuses a field", () => {
    expect(focusAfter(null, "odometerKm", true)).toBe("odometerKm");
  });

  it("clears the focus when the focused field loses it", () => {
    expect(focusAfter("stationName", "stationName", false)).toBeNull();
  });

  it("moves the focus to the other field", () => {
    expect(focusAfter("odometerKm", "stationName", true)).toBe("stationName");
  });

  it("ignores the late blur of the field the focus has left", () => {
    const afterFocus = focusAfter("odometerKm", "stationName", true);

    expect(focusAfter(afterFocus, "odometerKm", false)).toBe("stationName");
  });

  it("focuses the new field when the blur comes first", () => {
    const afterBlur = focusAfter("odometerKm", "odometerKm", false);

    expect(focusAfter(afterBlur, "stationName", true)).toBe("stationName");
  });

  it("keeps no focus for a blur without focus", () => {
    expect(focusAfter(null, "odometerKm", false)).toBeNull();
  });
});
