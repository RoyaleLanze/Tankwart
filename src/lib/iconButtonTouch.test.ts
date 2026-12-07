import { ICON_BUTTON_TOUCH, sizes } from "./theme";

describe("ICON_BUTTON_TOUCH", () => {
  it("makes a Paper icon button a 48 dp round touch target without margin", () => {
    expect(ICON_BUTTON_TOUCH.width).toBe(sizes("touch-min"));
    expect(ICON_BUTTON_TOUCH.height).toBe(sizes("touch-min"));
    expect(sizes("touch-min")).toBeGreaterThanOrEqual(48);
    expect(ICON_BUTTON_TOUCH.margin).toBe(0);
    expect(ICON_BUTTON_TOUCH.borderRadius).toBeGreaterThanOrEqual(sizes("touch-min") / 2);
  });
});
