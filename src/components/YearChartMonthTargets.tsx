import { Pressable, StyleSheet, View } from "react-native";

import type { MonthKey } from "@/features/stats/logic/period";
import { withAlpha } from "@/lib/color";
import { PRESSED_STATE_LAYER_OPACITY, useAppTheme } from "@/lib/theme";

type Props = {
  months: readonly MonthKey[];
  /** The width of the chart: every month gets an equal share, like the slots of the bars. */
  width: number;
  onSelect: (month: MonthKey) => void;
};

/**
 * Invisible touch layer over the year chart: one target per month across the whole slot and the
 * chart's full height, empty months included. The chart's own bar press is off, so this is the
 * only touch path. Not an accessibility element: TalkBack uses the chart's adjustable actions.
 */
export function YearChartMonthTargets({ months, width, onSelect }: Props) {
  const { colors } = useAppTheme();
  // See-through: an opaque ripple would hide the bars under it.
  const ripple = { color: withAlpha(colors.onSurface, PRESSED_STATE_LAYER_OPACITY) };
  return (
    <View
      style={[styles.layer, { width }]}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      {months.map((month) => (
        <Pressable
          key={month}
          testID={`year-chart-month-${month}`}
          style={{ width: width / months.length }}
          android_ripple={ripple}
          onPress={() => onSelect(month)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: "absolute", top: 0, bottom: 0, left: 0, flexDirection: "row" },
});
