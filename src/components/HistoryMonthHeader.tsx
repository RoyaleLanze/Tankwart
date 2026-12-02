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
        {joinDetails([
          formatMonthKey(month),
          t("yearChart.refuelings", { count: refuelingCount }),
          formatLiters(volumeMl),
          formatEuro(totalCents),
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
});
