import { Pressable, StyleSheet, View } from "react-native";

import type { MonthKey } from "@/features/stats/logic/period";

type Props = {
  months: readonly MonthKey[];
  onSelect: (month: MonthKey) => void;
};

/**
 * Invisible touch layer over the year chart: one target per month across the whole slot and the
 * chart's full height, empty months included. The chart's own bar press is off, so this is the
 * only touch path. Not an accessibility element: TalkBack uses the chart's adjustable actions.
 */
export function YearChartMonthTargets({ months, onSelect }: Props) {
  return (
    <View
      style={styles.layer}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      {months.map((month) => (
        <Pressable
          key={month}
          testID={`year-chart-month-${month}`}
          style={styles.target}
          onPress={() => onSelect(month)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, flexDirection: "row" },
  // Equal parts of the chart width: the same slots in which the bars are drawn.
  target: { flex: 1 },
});
