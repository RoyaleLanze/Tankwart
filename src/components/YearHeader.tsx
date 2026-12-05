import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

import {
  formatMetric,
  METRIC_LABEL_KEY,
  METRIC_SPOKEN_LABEL_KEY,
  speakMetric,
} from "@/features/stats/formatMetric";
import type { HeaderFigures } from "@/features/stats/logic/yearChart";
import type { YearMetric } from "@/features/stats/logic/yearStats";
import { toSpokenText } from "@/lib/format";
import { type TextKey, translate } from "@/lib/i18n";
import { spacing, useAppTheme } from "@/lib/theme";

type Props = {
  metric: YearMetric;
  year: number;
  /** The tapped month as text ("März 2026"), or null for the whole year. */
  monthLabel: string | null;
  figures: HeaderFigures;
};

/** The spoken variants say "Durchschnitt" instead of the "Ø" sign, which is read badly. */
const AVERAGE_KEYS: Record<HeaderFigures["averageScope"], { text: TextKey; spoken: TextKey }> = {
  month: { text: "yearChart.averagePerMonth", spoken: "yearChart.averagePerMonthSpoken" },
  year: { text: "yearChart.averageOfYear", spoken: "yearChart.averageOfYearSpoken" },
};

/**
 * The big number of the chosen metric above the chart (M12): the year, or the tapped month. One
 * live region, so TalkBack reads out the new figures when the year, metric or month changes.
 */
export function YearHeader({ metric, year, monthLabel, figures }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const { value, average, averageScope } = figures;
  const color = { color: colors.onSurface };
  const period = monthLabel ?? String(year);
  const title = t("yearChart.headerTitle", { metric: translate(METRIC_LABEL_KEY[metric]), period });
  const spokenTitle = t("yearChart.headerTitle", {
    metric: translate(METRIC_SPOKEN_LABEL_KEY[metric] ?? METRIC_LABEL_KEY[metric]),
    period,
  });
  const averageLine = (key: TextKey, format: typeof formatMetric) =>
    average === null ? null : translate(key, { value: format(metric, average), year });
  const averageText = averageLine(AVERAGE_KEYS[averageScope].text, formatMetric);
  const spoken = [
    spokenTitle,
    speakMetric(metric, value),
    averageLine(AVERAGE_KEYS[averageScope].spoken, speakMetric),
  ];

  return (
    <View
      style={styles.header}
      accessible
      accessibilityRole="header"
      accessibilityLiveRegion="polite"
      accessibilityLabel={toSpokenText(spoken.filter(Boolean).join(". "))}
    >
      <Text variant="labelLarge" style={color}>
        {title}
      </Text>
      <Text variant="displayMedium" style={[styles.value, color]}>
        {formatMetric(metric, value)}
      </Text>
      {averageText !== null && (
        <Text variant="bodyMedium" style={color}>
          {averageText}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing("space-1") },
  value: { fontVariant: ["tabular-nums"] },
});
