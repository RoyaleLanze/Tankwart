import { useRef } from "react";
import type {
  LayoutChangeEvent,
  LayoutRectangle,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollViewInstance,
} from "react-native";

import { spacing } from "./theme";

/** Space kept between the revealed bottom edge and the end of the visible area. */
const REVEAL_MARGIN = spacing("space-4");

/** Scroll events at 60 Hz, so the stored offset is current when the target grows. */
const SCROLL_EVENT_THROTTLE_MS = 16;

type Viewport = { offset: number; height: number };
type Target = { top: number; bottom: number };

/**
 * The scroll offset that brings the bottom of the target into the viewport, or null if it is
 * already visible. Scrolls down only, and never so far that the top of the target leaves the
 * viewport (a target higher than the viewport shows its top).
 */
export function revealOffset({ offset, height }: Viewport, { top, bottom }: Target): number | null {
  const needed = bottom + REVEAL_MARGIN - height;
  return needed > offset ? Math.min(needed, top) : null;
}

/**
 * Scrolls a ScrollView down when a child grows while it is active, e.g. when a warning appears
 * below the focused field and the keyboard covers the lower part of the screen. Without
 * activity (another field is being edited) nothing moves. Spread `scrollProps` on the
 * ScrollView and give `onTargetLayoutFor(id, active, event)` to each View that is a direct child
 * of it. Every target has its own height and activity. The call returns true if the target grew
 * while active, so a caller can make the reveal one-shot.
 *
 * A change that keeps the height, such as an error text replacing a hint of the same height,
 * needs `revealTarget(id)`. It brings the target into view now and again each time the ScrollView
 * shrinks (the keyboard opens a moment later) until it grows again (the keyboard closes).
 */
export function useRevealOnGrow() {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const viewport = useRef<Viewport>({ offset: 0, height: 0 });
  // Not set before the first layout, so a warning that is there from the start does not scroll.
  const targetLayouts = useRef(new Map<string, LayoutRectangle>());
  const armedId = useRef<string | null>(null);

  const scrollToReveal = (layout: LayoutRectangle) => {
    const offset = revealOffset(viewport.current, {
      top: layout.y,
      bottom: layout.y + layout.height,
    });
    if (offset !== null) scrollRef.current?.scrollTo({ y: offset });
  };

  const revealTarget = (id: string) => {
    armedId.current = id;
    const layout = targetLayouts.current.get(id);
    if (layout) scrollToReveal(layout);
  };

  const scrollProps = {
    ref: scrollRef,
    scrollEventThrottle: SCROLL_EVENT_THROTTLE_MS,
    onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      viewport.current.offset = event.nativeEvent.contentOffset.y;
    },
    // The height shrinks while the keyboard is open (KeyboardAvoidingView).
    onLayout: (event: LayoutChangeEvent) => {
      const { height } = event.nativeEvent.layout;
      const grew = height > viewport.current.height;
      viewport.current.height = height;
      if (grew) armedId.current = null;
      const armedLayout = armedId.current && targetLayouts.current.get(armedId.current);
      if (armedLayout) scrollToReveal(armedLayout);
    },
  };

  const onTargetLayoutFor = (
    id: string,
    active: boolean,
    { nativeEvent: { layout } }: LayoutChangeEvent,
  ): boolean => {
    const previous = targetLayouts.current.get(id);
    targetLayouts.current.set(id, layout);
    if (!active || previous === undefined || layout.height <= previous.height) return false;
    scrollToReveal(layout);
    return true;
  };

  return { scrollProps, onTargetLayoutFor, revealTarget };
}
