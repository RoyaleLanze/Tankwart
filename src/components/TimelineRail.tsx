import { StyleSheet, View } from "react-native";

import { useAppTheme } from "@/lib/theme";

/** Where a row sits in its month: the line is capped at the first and the last one. */
export type RailPosition = "first" | "middle" | "last" | "only";

const RAIL_WIDTH = 28;
const LINE_WIDTH = 2;
const DOT_SIZE = 14;
const DOT_BORDER = 3;
/** Aligns the dot with the first text line of the row body (12 dp padding + half a 24 dp line). */
const DOT_TOP = 17;
const DOT_CENTER = DOT_TOP + DOT_SIZE / 2;

/** Extent of the line per row position; a lone row has no line at all. */
const LINE_BY_POSITION = {
  first: { top: DOT_CENTER, bottom: 0 },
  middle: { top: 0, bottom: 0 },
  last: { top: 0, height: DOT_CENTER },
  only: null,
} as const;

/** Dot and vertical line of a history row. Decorative: hidden from screen readers. */
export function TimelineRail({ position }: { position: RailPosition }) {
  const { colors } = useAppTheme();
  const line = LINE_BY_POSITION[position];

  return (
    <View
      style={styles.rail}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID="timeline-rail"
    >
      {line && (
        <View
          testID="timeline-line"
          style={[styles.line, line, { backgroundColor: colors.outlineVariant }]}
        />
      )}
      <View
        style={[styles.dot, { backgroundColor: colors.surface, borderColor: colors.primary }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  rail: { width: RAIL_WIDTH },
  line: { position: "absolute", left: (RAIL_WIDTH - LINE_WIDTH) / 2, width: LINE_WIDTH },
  dot: {
    position: "absolute",
    top: DOT_TOP,
    left: (RAIL_WIDTH - DOT_SIZE) / 2,
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    borderWidth: DOT_BORDER,
  },
});
