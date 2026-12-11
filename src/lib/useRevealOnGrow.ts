import { useRef } from "react";
import type {
  LayoutChangeEvent,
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
 * ScrollView and give a layout handler to a View that is a direct child of it: `onTargetLayout`
 * for the first target (active while `isActive`), `onTargetLayoutFor(id, active, event)` for further
 * ones, each with its own height and activity.
 */
export function useRevealOnGrow(isActive: boolean) {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const viewport = useRef<Viewport>({ offset: 0, height: 0 });
  // Not set before the first layout, so a warning that is there from the start does not scroll.
  const targetHeights = useRef(new Map<string, number>());

  const scrollProps = {
    ref: scrollRef,
    scrollEventThrottle: SCROLL_EVENT_THROTTLE_MS,
    onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      viewport.current.offset = event.nativeEvent.contentOffset.y;
    },
    // The height shrinks while the keyboard is open (KeyboardAvoidingView).
    onLayout: (event: LayoutChangeEvent) => {
      viewport.current.height = event.nativeEvent.layout.height;
    },
  };

  const onTargetLayoutFor = (
    id: string,
    active: boolean,
    { nativeEvent: { layout } }: LayoutChangeEvent,
  ) => {
    const previousHeight = targetHeights.current.get(id);
    targetHeights.current.set(id, layout.height);
    if (!active || previousHeight === undefined || layout.height <= previousHeight) return;
    const offset = revealOffset(viewport.current, {
      top: layout.y,
      bottom: layout.y + layout.height,
    });
    if (offset !== null) scrollRef.current?.scrollTo({ y: offset });
  };

  const onTargetLayout = (event: LayoutChangeEvent) =>
    onTargetLayoutFor("default", isActive, event);

  return { scrollProps, onTargetLayout, onTargetLayoutFor };
}
