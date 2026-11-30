import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";
import { Button, Text } from "react-native-paper";

import type { MonthKey } from "@/features/stats/logic/period";
import { chartBars } from "@/features/stats/logic/yearChart";
import { canShiftYear, type YearRange } from "@/features/stats/logic/yearRange";
import { summarizeMetric, type YearMetric, type YearStats } from "@/features/stats/logic/yearStats";
import { formatMonthKey } from "@/lib/format";
import { LIST_BOTTOM_PADDING, sizes, spacing } from "@/lib/theme";

import { MetricSwitch } from "./MetricSwitch";
import { MonthDetails } from "./MonthDetails";
import { Stepper } from "./Stepper";
import { YearBarChart } from "./YearBarChart";
import { YearKpiTiles } from "./YearKpiTiles";

type Props = {
  stats: YearStats;
  /** Today as ISO date, for the average over the months that have passed. */
  today: string;
  /** The years the picker can reach. */
  range: YearRange;
  /** Moves the year by whole years (the screen keeps it in `range`). */
  onMoveYear: (offset: number) => void;
  onCompareMonths: () => void;
};

/** The year picker, the chart with the metric switch and marked months, the year's key figures and the way to the month comparison (M12). */
export function YearStatsContent({ stats, today, range, onMoveYear, onCompareMonths }: Props) {
  const { t } = useTranslation();
  const [metric, setMetric] = useState<YearMetric>("totalCents");
  const [selected, setSelected] = useState<MonthKey | null>(null);
  const summary = summarizeMetric(stats, metric, today);
  const bars = chartBars(stats, metric, summary);
  const selectedMonth = stats.months.find((month) => month.month === selected) ?? null;

  // The selected month belongs to the old year.
  const moveYear = (offset: number) => {
    setSelected(null);
    onMoveYear(offset);
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Stepper
        value={String(stats.year)}
        earlierLabel={t("yearChart.earlierYear")}
        laterLabel={t("yearChart.laterYear")}
        canMoveEarlier={canShiftYear(stats.year, -1, range)}
        canMoveLater={canShiftYear(stats.year, 1, range)}
        onMove={moveYear}
      />
      <MetricSwitch value={metric} onChange={setMetric} />
      <YearBarChart bars={bars} metric={metric} selected={selected} onSelect={setSelected} />
      {summary.highestMonth !== null && summary.lowestMonth !== null && (
        <View>
          <Text variant="bodyMedium">
            {t("yearChart.highest", { month: formatMonthKey(summary.highestMonth) })}
          </Text>
          <Text variant="bodyMedium">
            {t("yearChart.lowest", { month: formatMonthKey(summary.lowestMonth) })}
          </Text>
        </View>
      )}
      <MonthDetails month={selectedMonth} />
      <YearKpiTiles year={stats.year} total={stats.total} />
      <Button mode="outlined" onPress={onCompareMonths} contentStyle={styles.buttonContent}>
        {t("yearChart.compareMonths")}
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing("space-4"),
    padding: spacing("space-4"),
    paddingBottom: LIST_BOTTOM_PADDING,
  },
  buttonContent: { minHeight: sizes("touch-min") },
});
