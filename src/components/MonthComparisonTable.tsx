import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Divider, Icon, Text } from "react-native-paper";

import { COMPARISON_METRICS, type ComparisonMetric } from "@/features/stats/comparisonMetrics";
import type { MonthComparison } from "@/features/stats/logic/monthComparison";
import { translate } from "@/lib/i18n";
import { spacing, useAppTheme } from "@/lib/theme";

/** Shown instead of a value that does not exist (no refueling or no km in that month). */
const NO_VALUE = "–";
const ARROW_SIZE = 18;

type Props = {
  comparison: MonthComparison;
  /** Both months, already formatted: column captions and part of the spoken rows. */
  baseMonth: string;
  currentMonth: string;
};

/** Both months side by side, one row per figure with its difference (M13). */
export function MonthComparisonTable({ comparison, baseMonth, currentMonth }: Props) {
  const { colors } = useAppTheme();
  const captionColor = { color: colors.onSurfaceVariant };

  return (
    <View>
      <View style={styles.values}>
        <Text variant="labelLarge" style={[styles.value, captionColor]}>
          {baseMonth}
        </Text>
        <Text variant="labelLarge" style={[styles.value, captionColor]}>
          {currentMonth}
        </Text>
      </View>
      {COMPARISON_METRICS.map((metric) => (
        <View key={metric.figure}>
          <Divider />
          <MetricRow
            metric={metric}
            base={comparison.base[metric.figure]}
            current={comparison.current[metric.figure]}
            delta={comparison.delta[metric.figure]}
            months={{ base: baseMonth, current: currentMonth }}
          />
        </View>
      ))}
    </View>
  );
}

type RowProps = {
  metric: ComparisonMetric;
  base: number | null;
  current: number | null;
  delta: number | null;
  months: { base: string; current: string };
};

function MetricRow({ metric, base, current, delta, months }: RowProps) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const label = translate(metric.labelKey);
  const show = (value: number | null) => (value === null ? NO_VALUE : metric.format(value));
  const spoken = (value: number | null) =>
    value === null ? t("common.noValue") : metric.speak(value);
  const change = describeChange(delta, metric.format);
  const spokenChange = describeChange(delta, metric.speak);

  return (
    // One TalkBack node per figure, with the months named, as the captions are not part of the row.
    <View
      style={styles.row}
      accessible
      accessibilityLabel={t("comparison.rowLabel", {
        label: translate(metric.spokenLabelKey ?? metric.labelKey),
        baseMonth: months.base,
        base: spoken(base),
        currentMonth: months.current,
        current: spoken(current),
        change: spokenChange.text,
      })}
    >
      <Text variant="labelLarge" style={{ color: colors.onSurfaceVariant }}>
        {label}
      </Text>
      <View style={styles.values}>
        <Text variant="titleMedium" style={[styles.value, styles.number]}>
          {show(base)}
        </Text>
        <Text variant="titleMedium" style={[styles.value, styles.number]}>
          {show(current)}
        </Text>
      </View>
      <View style={styles.change}>
        {change.icon && <Icon source={change.icon} size={ARROW_SIZE} color={colors.onSurface} />}
        <Text variant="bodyMedium">{change.text}</Text>
      </View>
    </View>
  );
}

/** Arrow and words, so the direction never depends on a color. */
function describeChange(delta: number | null, formatAmount: (value: number) => string) {
  if (delta === null) return { icon: null, text: translate("comparison.noChange") };
  if (delta === 0) return { icon: null, text: translate("comparison.same") };
  const amount = formatAmount(Math.abs(delta));
  return delta > 0
    ? { icon: "arrow-up", text: translate("comparison.more", { amount }) }
    : { icon: "arrow-down", text: translate("comparison.less", { amount }) };
}

const styles = StyleSheet.create({
  row: { gap: spacing("space-1"), paddingVertical: spacing("space-3") },
  values: { flexDirection: "row", gap: spacing("space-3") },
  value: { flex: 1 },
  number: { fontVariant: ["tabular-nums"] },
  change: { flexDirection: "row", alignItems: "center", gap: spacing("space-1") },
});
