import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

import type { MonthKey } from "@/features/stats/logic/period";
import {
  DETAILS_SEPARATOR,
  formatEuro,
  formatLiters,
  formatLitersSpoken,
  formatMonthKey,
  joinDetails,
  toSpokenText,
} from "@/lib/format";
import { useIsLargeFont } from "@/lib/fontScale";
import { radius, spacing, useAppTheme } from "@/lib/theme";

type Props = {
  month: MonthKey;
  refuelingCount: number;
  volumeMl: number;
  totalCents: number;
};

/** Slim sticky month header on surface: month as a pill, right "182,40 € · 3 Betankungen · 112,5 L". */
export function HistoryMonthHeader({ month, refuelingCount, volumeMl, totalCents }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  // At a large font the summary wraps anyway: break after the total instead of before a "·".
  const largeFont = useIsLargeFont();
  const monthName = formatMonthKey(month);
  const count = t("yearChart.refuelings", { count: refuelingCount });
  const total = formatEuro(totalCents);
  // "November 2026: 2 Betankungen, 66,8 Liter, 112,69 €" instead of the visible "·" separators.
  const label = toSpokenText(
    t("history.monthLabel", {
      month: monthName,
      refuelings: count,
      liters: formatLitersSpoken(volumeMl),
      total,
    }),
  );

  return (
    <View
      style={[styles.header, { backgroundColor: colors.surface }]}
      accessible
      accessibilityRole="header"
      accessibilityLabel={label}
    >
      <View style={[styles.month, { backgroundColor: colors.primaryContainer }]}>
        <Text variant="titleSmall" style={{ color: colors.onPrimaryContainer }}>
          {monthName}
        </Text>
      </View>
      <Text variant="bodyMedium" style={[styles.summary, { color: colors.onSurfaceVariant }]}>
        <Text variant="titleSmall" style={{ color: colors.onSurface }}>
          {total}
        </Text>
        {largeFont ? "\n" : DETAILS_SEPARATOR}
        {joinDetails([count, formatLiters(volumeMl)])}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // Solid surface: the header is sticky and the rows scroll under it.
  header: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    columnGap: spacing("space-2"),
    rowGap: spacing("space-1"),
    paddingHorizontal: spacing("space-4"),
    paddingTop: spacing("space-3"),
    paddingBottom: spacing("space-2"),
  },
  month: {
    borderRadius: radius("radius-full"),
    paddingHorizontal: spacing("space-3"),
    paddingVertical: spacing("space-1"),
  },
  summary: { flexShrink: 1 },
});
