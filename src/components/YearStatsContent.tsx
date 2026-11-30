import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

import type { MonthKey } from "@/features/stats/logic/period";
import { chartBars } from "@/features/stats/logic/yearChart";
import { summarizeMetric, type YearMetric, type YearStats } from "@/features/stats/logic/yearStats";
import { formatMonth } from "@/lib/format";
import { LIST_BOTTOM_PADDING, spacing } from "@/lib/theme";

import { MetricSwitch } from "./MetricSwitch";
import { MonthDetails } from "./MonthDetails";
import { YearBarChart } from "./YearBarChart";

type Props = {
  stats: YearStats;
  /** Today as ISO date, for the average over the months that have passed. */
  today: string;
};

/** The year chart with the metric switch, the marked months and the values of the tapped month (M12). */
export function YearStatsContent({ stats, today }: Props) {
  const { t } = useTranslation();
  const [metric, setMetric] = useState<YearMetric>("totalCents");
  const [selected, setSelected] = useState<MonthKey | null>(null);
  const summary = summarizeMetric(stats, metric, today);
  const bars = chartBars(stats, metric, summary);
  const selectedMonth = stats.months.find((month) => month.month === selected) ?? null;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <MetricSwitch value={metric} onChange={setMetric} />
      <YearBarChart bars={bars} metric={metric} selected={selected} onSelect={setSelected} />
      {summary.highestMonth !== null && summary.lowestMonth !== null && (
        <View>
          <Text variant="bodyMedium">
            {t("yearChart.highest", { month: formatMonth(`${summary.highestMonth}-01`) })}
          </Text>
          <Text variant="bodyMedium">
            {t("yearChart.lowest", { month: formatMonth(`${summary.lowestMonth}-01`) })}
          </Text>
        </View>
      )}
      <MonthDetails month={selectedMonth} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing("space-4"),
    padding: spacing("space-4"),
    paddingBottom: LIST_BOTTOM_PADDING,
  },
});
