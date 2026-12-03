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

type Viewport = { offset: number; height: number };

/**
 * The scroll offset that brings `targetBottom` into the viewport, or null if it is already
 * visible. Scrolls down only: the top of the target is not considered.
 */
export function revealOffset({ offset, height }: Viewport, targetBottom: number): number | null {
  const needed = targetBottom + REVEAL_MARGIN - height;
  return needed > offset ? needed : null;
}

/**
 * Scrolls a ScrollView down when a child grows, e.g. when a warning appears below a field while
 * the keyboard covers the lower part of the screen. Spread `scrollProps` on the ScrollView and
 * give `onTargetLayout` to a View that is a direct child of it.
 */
export function useRevealOnGrow() {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const viewport = useRef<Viewport>({ offset: 0, height: 0 });
  // Not set before the first layout, so a warning that is there from the start does not scroll.
  const targetHeight = useRef<number | undefined>(undefined);

  const scrollProps = {
    ref: scrollRef,
    scrollEventThrottle: 16,
    onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      viewport.current.offset = event.nativeEvent.contentOffset.y;
    },
    // The height shrinks while the keyboard is open (KeyboardAvoidingView).
    onLayout: (event: LayoutChangeEvent) => {
      viewport.current.height = event.nativeEvent.layout.height;
    },
  };

  const onTargetLayout = ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
    const previousHeight = targetHeight.current;
    targetHeight.current = layout.height;
    if (previousHeight === undefined || layout.height <= previousHeight) return;
    const offset = revealOffset(viewport.current, layout.y + layout.height);
    if (offset !== null) scrollRef.current?.scrollTo({ y: offset });
  };

  return { scrollProps, onTargetLayout };
}
