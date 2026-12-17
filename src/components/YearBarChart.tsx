import { useTranslation } from "react-i18next";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { BarChart, type barDataItem } from "react-native-gifted-charts";
import { Icon, Text } from "react-native-paper";

import type { MonthKey } from "@/features/stats/logic/period";
import {
  axisLabelHeight,
  type ChartBar,
  DEFAULT_AXIS_LABEL_HEIGHT,
} from "@/features/stats/logic/yearChart";
import type { YearMetric } from "@/features/stats/logic/yearStats";
import { formatMonthNarrow } from "@/lib/format";
import { radius, spacing, typeStyle, useAppTheme } from "@/lib/theme";

import { AdjustableYearChart } from "./AdjustableYearChart";

const CHART_HEIGHT = 160;
const BAR_SHARE_OF_SLOT = 0.6;
const SELECTED_BORDER_WIDTH = 2;
// The amber peak bar has 2.05:1 against the background; its outline (outline-strong, 3:1) closes the gap.
const PEAK_BORDER_WIDTH = 1;
const MARK_ICON_SIZE = 16;
const RULE_SECTIONS = 4;
const LABEL_WIDTH = 24;
const AVERAGE_LINE_THICKNESS = 2;
const BEHIND_BARS = -1;

const MARK_ICON = { highest: "arrow-up-bold", lowest: "arrow-down-bold" } as const;

function barBorderWidth(mark: ChartBar["mark"], isSelected: boolean): number {
  if (isSelected) return SELECTED_BORDER_WIDTH;
  return mark === "highest" ? PEAK_BORDER_WIDTH : 0;
}

type Props = {
  bars: readonly ChartBar[];
  metric: YearMetric;
  selected: MonthKey | null;
  /** Drawn as a solid line behind the bars, labelled "Ø", or not at all. */
  average: number | null;
  onSelect: (month: MonthKey) => void;
};

/**
 * One bar per month (M12). Not by color alone: the highest and lowest month have an arrow above
 * the bar, the selected one a border (bar) and a highlighted axis letter. For TalkBack the chart is
 * one adjustable element ("Selected: March 2026: 182,40 €"), swiping up/down steps through the months.
 * Touch targets are an invisible layer of full-slot months over the chart (YearChartMonthTargets).
 */
export function YearBarChart({ bars, metric, selected, average, onSelect }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const { width, fontScale } = useWindowDimensions();
  // The axis letters are label-sm text, so their row grows with the system font.
  const labelStyle = typeStyle("label-sm");
  const { lineHeight = DEFAULT_AXIS_LABEL_HEIGHT } = labelStyle;
  const labelHeight = axisLabelHeight(lineHeight, fontScale);
  const slot = (width - 2 * spacing("space-4")) / bars.length;

  const data: barDataItem[] = bars.map((bar) => {
    const { mark } = bar;
    const markIcon = mark
      ? () => (
          // Background, so the average line does not run through the arrow of a bar close to it. It must
          // match the screen background: the chart sits on the screen, not on a card.
          <View style={{ backgroundColor: colors.background }}>
            <Icon source={MARK_ICON[mark]} size={MARK_ICON_SIZE} color={colors.onSurface} />
          </View>
        )
      : undefined;
    const isSelected = bar.month === selected;
    return {
      value: bar.value ?? 0,
      frontColor: bar.mark === "highest" ? colors.accent : colors.primary,
      barBorderWidth: barBorderWidth(bar.mark, isSelected),
      barBorderColor: isSelected ? colors.onSurface : colors.outline,
      labelComponent: () => (
        <View style={[styles.pill, isSelected && { backgroundColor: colors.primaryContainer }]}>
          <Text variant="labelSmall" style={isSelected && { color: colors.onPrimaryContainer }}>
            {formatMonthNarrow(bar.month)}
          </Text>
        </View>
      ),
      topLabelComponent: markIcon,
    };
  });

  return (
    <AdjustableYearChart bars={bars} metric={metric} selected={selected} onSelect={onSelect}>
      <BarChart
        data={data}
        width={width - 2 * spacing("space-4")}
        height={CHART_HEIGHT}
        overflowTop={MARK_ICON_SIZE}
        xAxisLabelsHeight={labelHeight}
        labelsDistanceFromXaxis={labelHeight - DEFAULT_AXIS_LABEL_HEIGHT}
        barWidth={slot * BAR_SHARE_OF_SLOT}
        spacing={slot * (1 - BAR_SHARE_OF_SLOT)}
        initialSpacing={0}
        endSpacing={0}
        yAxisLabelWidth={0}
        hideYAxisText
        yAxisThickness={0}
        noOfSections={RULE_SECTIONS}
        rulesColor={colors.outlineVariant}
        xAxisColor={colors.outline}
        barBorderTopLeftRadius={radius("radius-xs")}
        barBorderTopRightRadius={radius("radius-xs")}
        showReferenceLine1={average !== null}
        referenceLine1Position={average ?? 0}
        referenceLine1Config={{
          color: colors.onSurface,
          thickness: AVERAGE_LINE_THICKNESS,
          type: "solid",
          // Behind the bars: no theme color has 3:1 on the bars (dark ones in light mode, light ones in
          // dark mode) and on the background at once. In the gaps it only touches the background.
          zIndex: BEHIND_BARS,
          // Not by color alone: the line carries its own label, the header says what it means.
          labelText: t("yearChart.averageLine"),
          labelTextStyle: {
            ...labelStyle,
            color: colors.onSurface,
            backgroundColor: colors.background,
            top: -lineHeight,
            right: 0,
            // The glyph of a large system font overhangs its measured width and was cut at the edge.
            paddingHorizontal: spacing("space-1"),
          },
        }}
        disableScroll
        disablePress
      />
    </AdjustableYearChart>
  );
}

const styles = StyleSheet.create({
  // Fixed width: the selection pill is not narrow, whatever the letter. No vertical padding: the
  // library clips the label to the row height.
  pill: {
    width: LABEL_WIDTH,
    alignItems: "center",
    borderRadius: radius("radius-sm"),
  },
});
