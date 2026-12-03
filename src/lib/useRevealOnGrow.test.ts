import { renderHook } from "@testing-library/react-native";
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent } from "react-native";

import { revealOffset, useRevealOnGrow } from "./useRevealOnGrow";

// The margin below the revealed edge is space-4 = 16.
const MARGIN = 16;

const layoutEvent = (y: number, height: number) =>
  ({ nativeEvent: { layout: { x: 0, y, width: 300, height } } }) as LayoutChangeEvent;
const scrollEvent = (y: number) =>
  ({ nativeEvent: { contentOffset: { x: 0, y } } }) as NativeSyntheticEvent<NativeScrollEvent>;

describe("revealOffset", () => {
  const viewport = { offset: 100, height: 400 };

  it("returns null when the bottom is visible", () => {
    expect(revealOffset(viewport, 400)).toBeNull();
  });

  it("returns null at the exact limit including the margin", () => {
    expect(revealOffset(viewport, 500 - MARGIN)).toBeNull();
  });

  it("scrolls just far enough to show the bottom with the margin", () => {
    expect(revealOffset(viewport, 600)).toBe(600 + MARGIN - 400);
  });

  it("never scrolls up for a target above the viewport", () => {
    expect(revealOffset(viewport, 50)).toBeNull();
  });
});

describe("useRevealOnGrow", () => {
  async function setup() {
    const hook = await renderHook(() => useRevealOnGrow());
    const scrollTo = jest.fn();
    // The hook owns the ref; stands in for the real ScrollView.
    (hook.result.current.scrollProps.ref as { current: unknown }).current = { scrollTo };
    hook.result.current.scrollProps.onLayout(layoutEvent(0, 400));
    return { ...hook.result.current, scrollTo };
  }

  it("scrolls down when the target grows below the visible area", async () => {
    const { onTargetLayout, scrollTo } = await setup();

    onTargetLayout(layoutEvent(380, 50));
    onTargetLayout(layoutEvent(380, 90));

    expect(scrollTo).toHaveBeenCalledWith({ y: 380 + 90 + MARGIN - 400 });
  });

  it("takes the current scroll offset into account", async () => {
    const { onTargetLayout, scrollProps, scrollTo } = await setup();
    scrollProps.onScroll(scrollEvent(200));

    onTargetLayout(layoutEvent(380, 50));
    onTargetLayout(layoutEvent(380, 90));

    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("does not scroll on the first layout, e.g. a warning that is there from the start", async () => {
    const { onTargetLayout, scrollTo } = await setup();

    onTargetLayout(layoutEvent(380, 90));

    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("does not scroll when the target shrinks or stays the same", async () => {
    const { onTargetLayout, scrollTo } = await setup();

    onTargetLayout(layoutEvent(380, 90));
    onTargetLayout(layoutEvent(380, 90));
    onTargetLayout(layoutEvent(380, 50));

    expect(scrollTo).not.toHaveBeenCalled();
  });
});
