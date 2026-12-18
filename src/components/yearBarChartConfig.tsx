import type { ComponentProps } from "react";
import { StyleSheet, type TextStyle, View } from "react-native";
import type { BarChart, barDataItem } from "react-native-gifted-charts";
import { Icon, Text } from "react-native-paper";

import type { MonthKey } from "@/features/stats/logic/period";
import {
  barBorder,
  type ChartBar,
  DEFAULT_AXIS_LABEL_HEIGHT,
} from "@/features/stats/logic/yearChart";
import { formatMonthNarrow } from "@/lib/format";
import { type AppTheme, ICON_SIZE_SMALL, radius, spacing } from "@/lib/theme";

type Colors = AppTheme["colors"];
type ChartProps = ComponentProps<typeof BarChart>;

const MARK_ICON = { highest: "arrow-up-bold", lowest: "arrow-down-bold" } as const;
const LABEL_WIDTH = 24;
const AVERAGE_LINE_THICKNESS = 2;
const BEHIND_BARS = -1;
const RULE_SECTIONS = 4;

/** The bars of the year chart with the arrow above the extremes and the pill under the selected month. */
export function buildBarData(
  bars: readonly ChartBar[],
  selected: MonthKey | null,
  colors: Colors,
): barDataItem[] {
  return bars.map((bar) => {
    const { mark } = bar;
    const isSelected = bar.month === selected;
    const border = barBorder(mark, isSelected);
    return {
      value: bar.value ?? 0,
      frontColor: mark === "highest" ? colors.accent : colors.primary,
      barBorderWidth: border.width,
      barBorderColor: border.emphasis === "selected" ? colors.onSurface : colors.outline,
      labelComponent: () => (
        <View style={[styles.pill, isSelected && { backgroundColor: colors.primaryContainer }]}>
          <Text variant="labelSmall" style={isSelected && { color: colors.onPrimaryContainer }}>
            {formatMonthNarrow(bar.month)}
          </Text>
        </View>
      ),
      topLabelComponent: mark ? () => <MarkArrow mark={mark} colors={colors} /> : undefined,
    };
  });
}

// Background, so the average line does not run through the arrow of a bar close to it. It must
// match the screen background: the chart sits on the screen, not on a card.
function MarkArrow({ mark, colors }: { mark: "highest" | "lowest"; colors: Colors }) {
  return (
    <View style={{ backgroundColor: colors.background }}>
      <Icon source={MARK_ICON[mark]} size={ICON_SIZE_SMALL} color={colors.onSurface} />
    </View>
  );
}

/** Chart props that depend on neither data nor screen size. */
export function chartStyleProps(colors: Colors): Partial<ChartProps> {
  return {
    overflowTop: ICON_SIZE_SMALL,
    initialSpacing: 0,
    endSpacing: 0,
    yAxisLabelWidth: 0,
    hideYAxisText: true,
    yAxisThickness: 0,
    noOfSections: RULE_SECTIONS,
    rulesColor: colors.outlineVariant,
    xAxisColor: colors.outline,
    barBorderTopLeftRadius: radius("radius-xs"),
    barBorderTopRightRadius: radius("radius-xs"),
    disableScroll: true,
    disablePress: true,
  };
}

/** The axis label text style with its line height resolved: the average label is lifted by it. */
export type AxisLabelStyle = TextStyle & { lineHeight: number };

type AverageLine = {
  /** Null: no line. */
  average: number | null;
  label: string;
  labelStyle: AxisLabelStyle;
  colors: Colors;
};

/** The solid average line with its "Ø" label, or props that hide it. */
export function averageLineProps({
  average,
  label,
  labelStyle,
  colors,
}: AverageLine): Partial<ChartProps> {
  return {
    showReferenceLine1: average !== null,
    referenceLine1Position: average ?? 0,
    referenceLine1Config: {
      color: colors.onSurface,
      thickness: AVERAGE_LINE_THICKNESS,
      type: "solid",
      // Behind the bars: no theme color has 3:1 on the bars (dark ones in light mode, light ones in
      // dark mode) and on the background at once. In the gaps it only touches the background.
      zIndex: BEHIND_BARS,
      // Not by color alone: the line carries its own label, the header says what it means.
      labelText: label,
      labelTextStyle: {
        ...labelStyle,
        color: colors.onSurface,
        backgroundColor: colors.background,
        top: -labelStyle.lineHeight,
        right: 0,
        // The glyph of a large system font overhangs its measured width and was cut at the edge.
        paddingHorizontal: spacing("space-1"),
      },
    },
  };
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
