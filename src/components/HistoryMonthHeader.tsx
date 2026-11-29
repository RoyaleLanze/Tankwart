import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

import type { MonthKey } from "@/features/stats/logic/period";
import { formatEuro, formatLiters, formatMonth } from "@/lib/format";
import { spacing, useAppTheme } from "@/lib/theme";

type Props = {
  month: MonthKey;
  refuelingCount: number;
  volumeMl: number;
  totalCents: number;
};

/** Month header of the history on primary-container: "November 2026 · 3 Betankungen · 112,5 L · 182,40 €". */
export function HistoryMonthHeader({ month, refuelingCount, volumeMl, totalCents }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();

  return (
    <View style={[styles.header, { backgroundColor: colors.primaryContainer }]}>
      <Text
        variant="titleSmall"
        style={{ color: colors.onPrimaryContainer }}
        accessibilityRole="header"
      >
        {t("history.monthSummary", {
          count: refuelingCount,
          // formatMonth takes any day of the month.
          month: formatMonth(`${month}-01`),
          liters: formatLiters(volumeMl),
          total: formatEuro(totalCents),
        })}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing("space-4"),
    paddingVertical: spacing("space-3"),
  },
});
