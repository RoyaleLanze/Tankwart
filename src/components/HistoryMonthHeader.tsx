import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

import type { MonthKey } from "@/features/stats/logic/period";
import { formatEuro, formatLiters, formatMonthKey, joinDetails } from "@/lib/format";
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

  return (
    <View
      style={[styles.header, { backgroundColor: colors.primaryContainer }]}
      accessible
      accessibilityRole="header"
    >
      <View style={styles.title}>
        <Text variant="titleSmall" style={color}>
          {formatMonthKey(month)}
        </Text>
        <Text variant="titleSmall" style={color}>
          {formatEuro(totalCents)}
        </Text>
      </View>
      <Text variant="bodyMedium" style={color}>
        {joinDetails([
          t("yearChart.refuelings", { count: refuelingCount }),
          formatLiters(volumeMl),
        ])}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing("space-4"),
    paddingVertical: spacing("space-3"),
  },
  title: { flexDirection: "row", justifyContent: "space-between", gap: spacing("space-2") },
});
