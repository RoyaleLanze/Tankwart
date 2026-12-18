import {
  FAB_MARGIN,
  LIST_BOTTOM_PADDING,
  SNACKBAR_ABOVE_FAB,
  SNACKBAR_ABOVE_NAVIGATION_BAR,
  sizes,
} from "./theme";

describe("FAB and snackbar offsets", () => {
  it("keeps the FAB and one margin above and below it free at the end of a list", () => {
    expect(LIST_BOTTOM_PADDING).toBe(sizes("fab") + 2 * FAB_MARGIN);
  });

  it("puts a snackbar above the FAB at the FAB's top edge, not above its margin", () => {
    const fabTopAboveNavigationBar = LIST_BOTTOM_PADDING - FAB_MARGIN;
    expect(SNACKBAR_ABOVE_FAB - SNACKBAR_ABOVE_NAVIGATION_BAR).toBe(fabTopAboveNavigationBar);
  });
});
