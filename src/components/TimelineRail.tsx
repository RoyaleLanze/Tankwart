import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

import { useIsLargeFont } from "@/lib/fontScale";
import { spacing, useAppTheme } from "@/lib/theme";

export const RAIL_WIDTH = 28;
export const LINE_WIDTH = 2;
/** Left edge of the line inside the rail. */
export const RAIL_LINE_LEFT = (RAIL_WIDTH - LINE_WIDTH) / 2;
/** Space left of a history row; the month header is aligned to the same grid. */
export const ROW_PADDING_LEFT = spacing("space-3");
/** Line pieces overlap by this much, so pixel rounding leaves no hairline gap between them. */
export const LINE_SEAM_OVERLAP = 1;
const DOT_SIZE = 14;
const DOT_BORDER = 3;
/** Space above and below the text of a row; the first line box starts below it. */
export const ROW_VERTICAL_PADDING = spacing("space-3");

/**
 * Dot and vertical line of a history row. Decorative: hidden from screen readers.
 * The line is continuous: it reaches up to the previous row or the month chip and runs on
 * down to the next row; only the last row of the whole list ends at its dot. A list without a
 * month chip above (the home screen) starts at the dot of its first row (`isFirst`).
 *
 * The dot is centered in a box that is as high as the first text line of the row. An invisible
 * text of the same variant gives that height, so the dot follows the system font size exactly
 * (Android scales large fonts non-linearly, so a calculated height drifts from it).
 */
export function TimelineRail({ isFirst = false, isLast }: { isFirst?: boolean; isLast: boolean }) {
  const { colors } = useAppTheme();
  // At a large font the date line is the first one, otherwise the station title. The probe must
  // use the same variant and font scaling as that line (no maxFontSizeMultiplier on only one of
  // them), otherwise the dot drifts away from the line.
  const firstLineVariant = useIsLargeFont() ? "labelLarge" : "titleMedium";
  const line = [styles.line, { backgroundColor: colors.outline }];

  return (
    <View
      style={styles.rail}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID="timeline-rail"
    >
      <View style={styles.firstLine}>
        <Text variant={firstLineVariant} style={styles.probe} testID="timeline-probe">
          {" "}
        </Text>
        {!isFirst && <View testID="timeline-line-above" style={[line, styles.above]} />}
        {!isLast && <View testID="timeline-line-below" style={[line, styles.belowFirstLine]} />}
        <View
          style={[styles.dot, { backgroundColor: colors.surface, borderColor: colors.primary }]}
        />
      </View>
      {!isLast && <View style={[line, styles.belowRest]} />}
    </View>
  );
}

const styles = StyleSheet.create({
  rail: { width: RAIL_WIDTH },
  firstLine: { marginTop: ROW_VERTICAL_PADDING, alignItems: "center", justifyContent: "center" },
  probe: { opacity: 0 },
  line: { position: "absolute", left: RAIL_LINE_LEFT, width: LINE_WIDTH },
  // From the top of the row (the padding above the first line) to the middle of the first line.
  above: { top: -ROW_VERTICAL_PADDING - LINE_SEAM_OVERLAP, bottom: "50%" },
  belowFirstLine: { top: "50%", bottom: 0 },
  belowRest: {
    position: "relative",
    left: RAIL_LINE_LEFT,
    marginTop: -LINE_SEAM_OVERLAP,
    flex: 1,
  },
  dot: {
    position: "absolute",
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    borderWidth: DOT_BORDER,
  },
});
