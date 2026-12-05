import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import type { MonthKey } from "@/features/stats/logic/period";
import { formatMonthKey } from "@/lib/format";
import { spacing } from "@/lib/theme";

import { StatusBadge } from "./StatusBadge";

type Props = { highest: MonthKey; lowest: MonthKey };

/** Highest and lowest month of the chart, with the same arrows and the same accent as the bars (M12). */
export function YearExtremeBadges({ highest, lowest }: Props) {
  const { t } = useTranslation();

  return (
    <View style={styles.row}>
      <StatusBadge
        icon="arrow-up-bold"
        tone="accent"
        label={t("yearChart.highest", { month: formatMonthKey(highest) })}
      />
      <StatusBadge
        icon="arrow-down-bold"
        tone="neutral"
        label={t("yearChart.lowest", { month: formatMonthKey(lowest) })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: spacing("space-2") },
});
