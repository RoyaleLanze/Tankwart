import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, type AccessibilityActionEvent, View } from "react-native";

import { speakMetric } from "@/features/stats/formatMetric";
import type { MonthKey } from "@/features/stats/logic/period";
import { type ChartBar, stepMonth, toggleMonth } from "@/features/stats/logic/yearChart";
import type { YearMetric } from "@/features/stats/logic/yearStats";
import { formatMonthKey, toSpokenText } from "@/lib/format";

import { YearChartMonthTargets } from "./YearChartMonthTargets";

const CLEAR_SELECTION_ACTION = "clearSelection";

type Props = {
  bars: readonly ChartBar[];
  metric: YearMetric;
  selected: MonthKey | null;
  /** The new selection: a month, or null when the selected month was tapped again or cleared. */
  onSelect: (month: MonthKey | null) => void;
  /** Width of the drawn chart; the touch layer gets exactly the same, so they cannot drift apart. */
  width: number;
  /** The drawn chart; hidden from TalkBack, which only sees this wrapper. */
  children: ReactNode;
};

/**
 * Makes the year chart one TalkBack element: role "adjustable", the selected month and its value
 * as the value (announced when it changes), increment/decrement step through the months, and
 * "clear selection" takes it back. The drawn chart and the touch layer on top of it are hidden
 * from accessibility (no empty focus stops).
 */
export function AdjustableYearChart({ bars, metric, selected, onSelect, width, children }: Props) {
  const { t } = useTranslation();
  const selectedBar = bars.find((bar) => bar.month === selected);
  const spoken = selectedBar
    ? toSpokenText(
        t("yearChart.barLabel", {
          month: formatMonthKey(selectedBar.month),
          value: speakMetric(metric, selectedBar.value),
        }),
      )
    : undefined;

  const onAction = ({ nativeEvent }: AccessibilityActionEvent) => {
    const { actionName } = nativeEvent;
    if (actionName === CLEAR_SELECTION_ACTION) {
      onSelect(null);
      AccessibilityInfo.announceForAccessibility(t("yearChart.selectionCleared"));
    } else if (actionName === "increment" || actionName === "decrement") {
      const next = stepMonth(bars, selected, actionName === "increment" ? 1 : -1);
      if (next !== null && next !== selected) onSelect(next);
      // At the first/last month the value does not change, so TalkBack would stay silent.
      else if (spoken) AccessibilityInfo.announceForAccessibility(spoken);
    }
  };

  return (
    <View
      style={{ width }}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={t("yearChart.chartLabel")}
      accessibilityHint={t("yearChart.chartHint")}
      accessibilityValue={{ text: spoken }}
      accessibilityActions={[
        { name: "increment", label: t("yearChart.nextMonth") },
        { name: "decrement", label: t("yearChart.previousMonth") },
        ...(selected
          ? [{ name: CLEAR_SELECTION_ACTION, label: t("yearChart.clearSelection") }]
          : []),
      ]}
      onAccessibilityAction={onAction}
    >
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {children}
      </View>
      <YearChartMonthTargets
        months={bars.map((bar) => bar.month)}
        width={width}
        onSelect={(month) => onSelect(toggleMonth(selected, month))}
      />
    </View>
  );
}
