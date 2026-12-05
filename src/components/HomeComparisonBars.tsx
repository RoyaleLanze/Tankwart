import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

import { barWidthRatio } from "@/features/stats/logic/comparisonBars";
import type { MonthStats } from "@/features/stats/logic/period";
import { formatEuro, formatMonthShort } from "@/lib/format";
import { radius, spacing, useAppTheme } from "@/lib/theme";

type Props = {
  current: MonthStats;
  previous: MonthStats;
};

const BAR_HEIGHT = 8;
const PERCENT = 100;

/**
 * This month and the previous one as two bars on the hero card, measured against the larger
 * amount. Three columns (month, bar, amount) keep the rows aligned and the bar track equally
 * long. Decorative: the hero card speaks both amounts, so TalkBack skips the bars.
 */
export function HomeComparisonBars({ current, previous }: Props) {
  const { colors } = useAppTheme();
  const text = { color: colors.onPrimaryContainer };
  const max = Math.max(current.totalCents, previous.totalCents);
  // The previous month is `on-surface-variant`: `outline-strong` is too faint on the hero.
  const bars = [
    { stats: current, color: colors.primary },
    { stats: previous, color: colors.onSurfaceVariant },
  ];

  return (
    <View
      style={styles.row}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={styles.column}>
        {bars.map(({ stats }) => (
          <Text key={stats.month} variant="labelLarge" style={text}>
            {formatMonthShort(stats.month)}
          </Text>
        ))}
      </View>
      <View style={[styles.column, styles.tracks]}>
        {bars.map(({ stats, color }) => (
          <View key={stats.month} style={styles.track}>
            <View
              style={[
                styles.bar,
                {
                  backgroundColor: color,
                  width: `${barWidthRatio(stats.totalCents, max) * PERCENT}%`,
                },
              ]}
            />
          </View>
        ))}
      </View>
      <View style={styles.column}>
        {bars.map(({ stats }) => (
          <Text key={stats.month} variant="labelLarge" style={[styles.amount, text]}>
            {formatEuro(stats.totalCents)}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: spacing("space-2"), marginTop: spacing("space-2") },
  column: { gap: spacing("space-1") },
  // Each track gets half of the (stretched) column, as high as a text line.
  tracks: { flex: 1 },
  track: { flex: 1, justifyContent: "center" },
  bar: { height: BAR_HEIGHT, borderRadius: radius("radius-full") },
  amount: { textAlign: "right", fontVariant: ["tabular-nums"] },
});
