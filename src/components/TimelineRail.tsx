import { StyleSheet, View } from "react-native";

import { spacing, typeStyle, useAppTheme } from "@/lib/theme";

/** Where a row sits in its month: the line is capped at the first and the last one. */
export type RailPosition = "first" | "middle" | "last" | "only";

const RAIL_WIDTH = 28;
const LINE_WIDTH = 2;
const DOT_SIZE = 14;
const DOT_BORDER = 3;
/** Space above and below the text of a row; the dot is placed relative to it. */
export const ROW_VERTICAL_PADDING = spacing("space-3");
/** The row title is `titleMedium` (token title-md); the dot sits at the middle of its first line. */
const TITLE_LINE_HEIGHT = typeStyle("title-md").lineHeight;
const DOT_TOP = ROW_VERTICAL_PADDING + (TITLE_LINE_HEIGHT - DOT_SIZE) / 2;
export const RAIL_DOT_CENTER = DOT_TOP + DOT_SIZE / 2;

/** Extent of the line per row position; a lone row has no line at all. */
const LINE_BY_POSITION = {
  first: { top: RAIL_DOT_CENTER, bottom: 0 },
  middle: { top: 0, bottom: 0 },
  last: { top: 0, height: RAIL_DOT_CENTER },
  only: null,
} as const;

/** Where a row sits in its section: first and last of `count`, or the only one. */
export function railPosition(index: number, count: number): RailPosition {
  if (count === 1) return "only";
  if (index === 0) return "first";
  return index === count - 1 ? "last" : "middle";
}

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
          style={[styles.line, line, { backgroundColor: colors.outline }]}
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
