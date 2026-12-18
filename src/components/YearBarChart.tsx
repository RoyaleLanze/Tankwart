import { useTranslation } from "react-i18next";
import { useWindowDimensions } from "react-native";
import { BarChart } from "react-native-gifted-charts";

import type { MonthKey } from "@/features/stats/logic/period";
import {
  axisLabelHeight,
  type ChartBar,
  DEFAULT_AXIS_LABEL_HEIGHT,
} from "@/features/stats/logic/yearChart";
import type { YearMetric } from "@/features/stats/logic/yearStats";
import { spacing, typeStyle, useAppTheme } from "@/lib/theme";

import { AdjustableYearChart } from "./AdjustableYearChart";
import { averageLineProps, buildBarData, chartStyleProps } from "./yearBarChartConfig";

const CHART_HEIGHT = 160;
const BAR_SHARE_OF_SLOT = 0.6;

type Props = {
  bars: readonly ChartBar[];
  metric: YearMetric;
  selected: MonthKey | null;
  /** Drawn as a solid line behind the bars, labelled "Ø", or not at all. */
  average: number | null;
  /** The new selection: tapping the selected month again clears it (null). */
  onSelect: (month: MonthKey | null) => void;
};

/**
 * One bar per month (M12). Not by color alone: the highest and lowest month have an arrow above
 * the bar, the selected one a border (bar) and a highlighted axis letter. For TalkBack the chart is
 * one adjustable element whose value is the selected month, as speakMetric reads it
 * ("Januar 2026: 1 Euro 74,9 Cent pro Liter.").
 * Touch targets are an invisible layer of full-slot months over the chart (YearChartMonthTargets).
 * What the bars and the average line look like is in yearBarChartConfig.
 */
export function YearBarChart({ bars, metric, selected, average, onSelect }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const { width, fontScale } = useWindowDimensions();
  // The axis letters are label-sm text, so their row grows with the system font.
  const typeLabel = typeStyle("label-sm");
  const lineHeight = typeLabel.lineHeight ?? DEFAULT_AXIS_LABEL_HEIGHT;
  const labelStyle = { ...typeLabel, lineHeight };
  const labelHeight = axisLabelHeight(lineHeight, fontScale);
  const chartWidth = width - 2 * spacing("space-4");
  const slot = chartWidth / bars.length;

  return (
    <AdjustableYearChart
      bars={bars}
      metric={metric}
      selected={selected}
      onSelect={onSelect}
      width={chartWidth}
    >
      <BarChart
        {...chartStyleProps(colors)}
        {...averageLineProps({ average, label: t("yearChart.averageLine"), labelStyle, colors })}
        data={buildBarData(bars, selected, colors)}
        width={chartWidth}
        height={CHART_HEIGHT}
        xAxisLabelsHeight={labelHeight}
        labelsDistanceFromXaxis={labelHeight - DEFAULT_AXIS_LABEL_HEIGHT}
        barWidth={slot * BAR_SHARE_OF_SLOT}
        spacing={slot * (1 - BAR_SHARE_OF_SLOT)}
      />
    </AdjustableYearChart>
  );
}
