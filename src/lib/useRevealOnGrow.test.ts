import { renderHook } from "@testing-library/react-native";
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent } from "react-native";

import { spacing } from "./theme";
import { revealOffset, showOffset, useRevealOnGrow } from "./useRevealOnGrow";

const MARGIN = spacing("space-4");
const VIEWPORT_HEIGHT = 400;

const layoutEvent = (y: number, height: number) =>
  ({ nativeEvent: { layout: { x: 0, y, width: 300, height } } }) as LayoutChangeEvent;
const scrollEvent = (y: number) =>
  ({ nativeEvent: { contentOffset: { x: 0, y } } }) as NativeSyntheticEvent<NativeScrollEvent>;

describe("revealOffset", () => {
  const viewport = { offset: 100, height: VIEWPORT_HEIGHT };

  it("returns null when the bottom is visible", () => {
    expect(revealOffset(viewport, { top: 300, bottom: 400 })).toBeNull();
  });

  it("returns null at the exact limit including the margin", () => {
    expect(revealOffset(viewport, { top: 300, bottom: 500 - MARGIN })).toBeNull();
  });

  it("scrolls just far enough to show the bottom with the margin", () => {
    expect(revealOffset(viewport, { top: 500, bottom: 600 })).toBe(600 + MARGIN - VIEWPORT_HEIGHT);
  });

  it("never scrolls up for a target above the viewport", () => {
    expect(revealOffset(viewport, { top: 0, bottom: 50 })).toBeNull();
  });

  it("keeps the top of a target that is higher than the viewport", () => {
    expect(revealOffset(viewport, { top: 200, bottom: 900 })).toBe(200);
  });
});

describe("showOffset", () => {
  const viewport = { offset: 100, height: VIEWPORT_HEIGHT };

  it("scrolls up to the top of a target above the viewport", () => {
    expect(showOffset(viewport, { top: 40, bottom: 90 })).toBe(40);
  });

  it("behaves like revealOffset for a target at or below the top", () => {
    expect(showOffset(viewport, { top: 500, bottom: 600 })).toBe(600 + MARGIN - VIEWPORT_HEIGHT);
    expect(showOffset(viewport, { top: 300, bottom: 400 })).toBeNull();
  });
});

describe("useRevealOnGrow", () => {
  async function setup(isActive = true) {
    const hook = await renderHook(() => useRevealOnGrow());
    const scrollTo = jest.fn();
    // The hook owns the ref; stands in for the real ScrollView.
    (hook.result.current.scrollProps.ref as { current: unknown }).current = { scrollTo };
    hook.result.current.scrollProps.onLayout(layoutEvent(0, VIEWPORT_HEIGHT));
    const { scrollProps, onTargetLayoutFor, revealTarget } = hook.result.current;
    const onTargetLayout = (event: LayoutChangeEvent) =>
      onTargetLayoutFor("target", isActive, event);
    return { scrollProps, onTargetLayoutFor, onTargetLayout, revealTarget, scrollTo };
  }

  it("scrolls down when the target grows below the visible area", async () => {
    const { onTargetLayout, scrollTo } = await setup();

    onTargetLayout(layoutEvent(380, 50));
    onTargetLayout(layoutEvent(380, 90));

    expect(scrollTo).toHaveBeenCalledWith({ y: 380 + 90 + MARGIN - VIEWPORT_HEIGHT });
  });

  it("takes the current scroll offset into account", async () => {
    const { onTargetLayout, scrollProps, scrollTo } = await setup();
    scrollProps.onScroll(scrollEvent(200));

    onTargetLayout(layoutEvent(380, 50));
    onTargetLayout(layoutEvent(380, 90));

    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("uses the viewport height after the keyboard shrank it", async () => {
    const { onTargetLayout, scrollProps, scrollTo } = await setup();
    scrollProps.onLayout(layoutEvent(0, 250));

    onTargetLayout(layoutEvent(150, 50));
    onTargetLayout(layoutEvent(150, 90));

    expect(scrollTo).toHaveBeenCalledWith({ y: 150 + 90 + MARGIN - 250 });
  });

  it("does not scroll when another field is focused", async () => {
    const { onTargetLayout, scrollTo } = await setup(false);

    onTargetLayout(layoutEvent(380, 50));
    onTargetLayout(layoutEvent(380, 90));

    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("does not scroll on the first layout of a target", async () => {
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

  it("keeps a separate height and activity per target", async () => {
    const { onTargetLayoutFor, onTargetLayout, scrollTo } = await setup(false);

    onTargetLayout(layoutEvent(0, 50));
    onTargetLayoutFor("second", true, layoutEvent(380, 50));
    onTargetLayout(layoutEvent(0, 90));
    expect(scrollTo).not.toHaveBeenCalled();

    onTargetLayoutFor("second", true, layoutEvent(380, 90));
    expect(scrollTo).toHaveBeenCalledWith({ y: 380 + 90 + MARGIN - VIEWPORT_HEIGHT });
  });

  it("does not scroll for an inactive additional target", async () => {
    const { onTargetLayoutFor, scrollTo } = await setup();

    onTargetLayoutFor("second", false, layoutEvent(380, 50));
    onTargetLayoutFor("second", false, layoutEvent(380, 90));

    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("reports whether the target grew while active", async () => {
    const { onTargetLayoutFor } = await setup();

    expect(onTargetLayoutFor("second", true, layoutEvent(0, 50))).toBe(false);
    expect(onTargetLayoutFor("second", false, layoutEvent(0, 90))).toBe(false);
    expect(onTargetLayoutFor("second", true, layoutEvent(0, 120))).toBe(true);
  });

  describe("revealTarget", () => {
    // The target ends at 370; it is visible in the full viewport but not in the shrunk one.
    const TARGET_TOP = 280;
    const TARGET_HEIGHT = 90;
    const SHRUNK_HEIGHT = 250;
    const SHRUNK_OFFSET = TARGET_TOP + TARGET_HEIGHT + MARGIN - SHRUNK_HEIGHT;

    async function setupTarget() {
      const result = await setup(false);
      result.onTargetLayout(layoutEvent(TARGET_TOP, TARGET_HEIGHT));
      return result;
    }

    it("scrolls at once when the target is hidden", async () => {
      const { scrollProps, revealTarget, scrollTo } = await setupTarget();
      scrollProps.onLayout(layoutEvent(0, SHRUNK_HEIGHT));

      revealTarget("target");

      expect(scrollTo).toHaveBeenCalledWith({ y: SHRUNK_OFFSET });
    });

    it("scrolls up when the user scrolled the target out of view", async () => {
      const { scrollProps, revealTarget, scrollTo } = await setupTarget();
      scrollProps.onScroll(scrollEvent(TARGET_TOP + 200));

      revealTarget("target");

      expect(scrollTo).toHaveBeenCalledWith({ y: TARGET_TOP });
    });

    it("does not scroll when the target is already visible", async () => {
      const { revealTarget, scrollTo } = await setupTarget();

      revealTarget("target");

      expect(scrollTo).not.toHaveBeenCalled();
    });

    it("scrolls when the viewport shrinks afterwards, e.g. the keyboard opens", async () => {
      const { scrollProps, revealTarget, scrollTo } = await setupTarget();
      revealTarget("target");

      scrollProps.onLayout(layoutEvent(0, SHRUNK_HEIGHT));

      expect(scrollTo).toHaveBeenCalledWith({ y: SHRUNK_OFFSET });
    });

    it("does not scroll on a shrinking viewport without a reveal request", async () => {
      const { scrollProps, scrollTo } = await setupTarget();

      scrollProps.onLayout(layoutEvent(0, SHRUNK_HEIGHT));

      expect(scrollTo).not.toHaveBeenCalled();
    });

    it("keeps following when the viewport grows and shrinks again", async () => {
      const { scrollProps, revealTarget, scrollTo } = await setupTarget();
      revealTarget("target");
      scrollProps.onLayout(layoutEvent(0, VIEWPORT_HEIGHT + 100));

      scrollProps.onLayout(layoutEvent(0, SHRUNK_HEIGHT));

      expect(scrollTo).toHaveBeenCalledWith({ y: SHRUNK_OFFSET });
    });

    it("stops following after the returned stop function was called", async () => {
      const { scrollProps, revealTarget, scrollTo } = await setupTarget();
      const stop = revealTarget("target");
      stop();

      scrollProps.onLayout(layoutEvent(0, SHRUNK_HEIGHT));

      expect(scrollTo).not.toHaveBeenCalled();
    });

    it("keeps a newer request when an older one is stopped", async () => {
      const { scrollProps, onTargetLayoutFor, revealTarget, scrollTo } = await setupTarget();
      onTargetLayoutFor("other", false, layoutEvent(TARGET_TOP, TARGET_HEIGHT));
      const stopOld = revealTarget("target");
      revealTarget("other");
      stopOld();

      scrollProps.onLayout(layoutEvent(0, SHRUNK_HEIGHT));

      expect(scrollTo).toHaveBeenCalledWith({ y: SHRUNK_OFFSET });
    });

    it("ignores a target that has not been laid out", async () => {
      const { revealTarget, scrollProps, scrollTo } = await setupTarget();

      revealTarget("unknown");
      scrollProps.onLayout(layoutEvent(0, SHRUNK_HEIGHT));

      expect(scrollTo).not.toHaveBeenCalled();
    });
  });
});
