import {
  FAB_MARGIN,
  LIST_BOTTOM_PADDING,
  SNACKBAR_ABOVE_FAB,
  SNACKBAR_ABOVE_NAVIGATION_BAR,
} from "./theme";

describe("FAB and snackbar offsets", () => {
  it("keeps 88 dp free at the end of a list for the FAB and its margins", () => {
    expect(LIST_BOTTOM_PADDING).toBe(88);
  });

  it("puts a snackbar 72 dp above the navigation bar, at the top edge of the FAB", () => {
    expect(SNACKBAR_ABOVE_FAB - SNACKBAR_ABOVE_NAVIGATION_BAR).toBe(72);
    expect(FAB_MARGIN).toBe(16);
  });
});
