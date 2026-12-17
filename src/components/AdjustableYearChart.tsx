import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { type AccessibilityActionEvent, View } from "react-native";

import { speakMetric } from "@/features/stats/formatMetric";
import type { MonthKey } from "@/features/stats/logic/period";
import { type ChartBar, stepMonth } from "@/features/stats/logic/yearChart";
import type { YearMetric } from "@/features/stats/logic/yearStats";
import { formatMonthKey, toSpokenText } from "@/lib/format";

import { YearChartMonthTargets } from "./YearChartMonthTargets";

type Props = {
  bars: readonly ChartBar[];
  metric: YearMetric;
  selected: MonthKey | null;
  onSelect: (month: MonthKey) => void;
  /** The drawn chart; hidden from TalkBack, which only sees this wrapper. */
  children: ReactNode;
};

/**
 * Makes the year chart one TalkBack element: role "adjustable", labelled with the selected month
 * and its value, swiping up/down (increment/decrement) steps through the months. The drawn chart
 * and the touch layer on top of it are hidden from accessibility (no empty focus stops).
 */
export function AdjustableYearChart({ bars, metric, selected, onSelect, children }: Props) {
  const { t } = useTranslation();
  const selectedBar = bars.find((bar) => bar.month === selected);
  const label = selectedBar
    ? t("yearChart.chartLabelSelected", {
        bar: toSpokenText(
          t("yearChart.barLabel", {
            month: formatMonthKey(selectedBar.month),
            value: speakMetric(metric, selectedBar.value),
          }),
        ),
      })
    : t("yearChart.chartLabel");

  const onAction = ({ nativeEvent }: AccessibilityActionEvent) => {
    if (nativeEvent.actionName === "increment") onSelect(stepMonth(bars, selected, 1));
    if (nativeEvent.actionName === "decrement") onSelect(stepMonth(bars, selected, -1));
  };

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityActions={[
        { name: "increment", label: t("yearChart.nextMonth") },
        { name: "decrement", label: t("yearChart.previousMonth") },
      ]}
      onAccessibilityAction={onAction}
    >
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {children}
      </View>
      <YearChartMonthTargets months={bars.map((bar) => bar.month)} onSelect={onSelect} />
    </View>
  );
}
