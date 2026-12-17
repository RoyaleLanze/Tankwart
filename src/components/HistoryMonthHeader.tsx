import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

import type { MonthKey } from "@/features/stats/logic/period";
import {
  DETAILS_SEPARATOR,
  formatEuro,
  formatLiters,
  formatEuroSpoken,
  formatLitersSpoken,
  formatMonthKey,
  joinDetails,
  toSpokenText,
} from "@/lib/format";
import { DATE_COLUMN_WIDTH } from "@/components/TimelineDate";
import {
  LINE_SEAM_OVERLAP,
  LINE_WIDTH,
  RAIL_LINE_LEFT,
  RAIL_WIDTH,
  ROW_PADDING_LEFT,
} from "@/components/TimelineRail";
import { useIsLargeFont } from "@/lib/fontScale";
import { radius, spacing, useAppTheme } from "@/lib/theme";

type Props = {
  month: MonthKey;
  refuelingCount: number;
  volumeMl: number;
  totalCents: number;
  /** First month of the list: its rail line starts at the chip instead of above it. */
  isFirst: boolean;
};

const HEADER_PADDING_X = spacing("space-4");
const HEADER_PADDING_TOP = spacing("space-3");
/** The first line starts below the chip's top edge, so it cannot peek out of the rounded corner. */
const FIRST_LINE_INSET = spacing("space-2");

/**
 * Slim month header: the month as a pill on the timeline rail (the line runs behind it),
 * right "182,40 € · 3 Betankungen · 112,5 L". At a large font the summary sits below the pill,
 * indented to the row texts so the line does not run through it.
 */
export function HistoryMonthHeader({
  month,
  refuelingCount,
  volumeMl,
  totalCents,
  isFirst,
}: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  // At a large font the summary wraps anyway: break after the total instead of before a "·".
  const largeFont = useIsLargeFont();
  // Same x as the rail line of the rows below: the date column is gone at a large font.
  const lineLeft = ROW_PADDING_LEFT + (largeFont ? 0 : DATE_COLUMN_WIDTH) + RAIL_LINE_LEFT;
  const summaryInset = ROW_PADDING_LEFT + RAIL_WIDTH - HEADER_PADDING_X;
  const monthName = formatMonthKey(month);
  const count = t("yearChart.refuelings", { count: refuelingCount });
  const total = formatEuro(totalCents);
  // "November 2026: 112,69 Euro, 2 Betankungen, 66,8 Liter": screen order, without the visible "·".
  const label = toSpokenText(
    t("history.monthLabel", {
      month: monthName,
      refuelings: count,
      liters: formatLitersSpoken(volumeMl),
      total: formatEuroSpoken(totalCents),
    }),
  );

  return (
    <View
      style={largeFont ? styles.stacked : styles.inline}
      accessible
      accessibilityRole="header"
      accessibilityLabel={label}
    >
      <View
        testID="month-header-line"
        style={[
          styles.line,
          { left: lineLeft, backgroundColor: colors.outline },
          isFirst && { top: HEADER_PADDING_TOP + FIRST_LINE_INSET },
        ]}
      />
      <View style={[styles.month, { backgroundColor: colors.primaryContainer }]}>
        <Text variant="titleSmall" style={{ color: colors.onPrimaryContainer }}>
          {monthName}
        </Text>
      </View>
      <Text
        variant="bodyMedium"
        style={[
          largeFont ? { marginLeft: summaryInset } : styles.summaryInline,
          { color: colors.onSurfaceVariant },
        ]}
      >
        <Text variant="titleSmall" style={{ color: colors.onSurface }}>
          {total}
        </Text>
        {largeFont ? "\n" : DETAILS_SEPARATOR}
        {joinDetails([count, formatLiters(volumeMl)])}
      </Text>
    </View>
  );
}

const header = {
  paddingHorizontal: HEADER_PADDING_X,
  paddingTop: HEADER_PADDING_TOP,
  paddingBottom: spacing("space-2"),
} as const;

const styles = StyleSheet.create({
  inline: {
    ...header,
    flexDirection: "row",
    // Chip and summary may not fit side by side (1.1 to 1.19 scale, a long month, a big total):
    // the summary then drops below the chip instead of squeezing into a narrow block.
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: spacing("space-2"),
    rowGap: spacing("space-1"),
  },
  stacked: { ...header, alignItems: "flex-start", rowGap: spacing("space-1") },
  line: { position: "absolute", top: -LINE_SEAM_OVERLAP, bottom: 0, width: LINE_WIDTH },
  month: {
    borderRadius: radius("radius-full"),
    paddingHorizontal: spacing("space-3"),
    paddingVertical: spacing("space-1"),
  },
  summaryInline: { flexShrink: 1, marginLeft: "auto" },
});
