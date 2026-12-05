import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

import type { MonthKey } from "@/features/stats/logic/period";
import {
  formatEuro,
  formatLiters,
  formatLitersSpoken,
  formatMonthKey,
  joinDetails,
  toSpokenText,
} from "@/lib/format";
import { spacing, useAppTheme } from "@/lib/theme";

type Props = {
  month: MonthKey;
  refuelingCount: number;
  volumeMl: number;
  totalCents: number;
};

/** Two-line month header on primary-container: month and total, below "3 Betankungen · 112,5 L". */
export function HistoryMonthHeader({ month, refuelingCount, volumeMl, totalCents }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const color = { color: colors.onPrimaryContainer };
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
      style={[styles.header, { backgroundColor: colors.primaryContainer }]}
      accessible
      accessibilityRole="header"
      accessibilityLabel={label}
    >
      <View style={styles.title}>
        <Text variant="titleSmall" style={[styles.month, color]}>
          {monthName}
        </Text>
        <Text variant="titleSmall" style={color}>
          {total}
        </Text>
      </View>
      <Text variant="bodyMedium" style={color}>
        {joinDetails([count, formatLiters(volumeMl)])}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing("space-4"),
    paddingVertical: spacing("space-3"),
  },
  // The month may wrap at large font sizes; the total keeps its width.
  month: { flexShrink: 1 },
  title: { flexDirection: "row", justifyContent: "space-between", gap: spacing("space-2") },
});
