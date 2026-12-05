import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

import { DetailRow } from "@/components/DetailRow";
import {
  formatMetric,
  METRIC_LABEL_KEY,
  METRIC_SPOKEN_LABEL_KEY,
  speakMetric,
  YEAR_METRICS,
} from "@/features/stats/formatMetric";
import type { MonthStats } from "@/features/stats/logic/period";
import { metricValue } from "@/features/stats/logic/yearStats";
import { formatMonthKey, joinDetails } from "@/lib/format";
import { translate } from "@/lib/i18n";
import { cardSurface, radius, spacing, useAppTheme } from "@/lib/theme";

type Props = { month: MonthStats | null };

/**
 * The values of the tapped month as text (M12), so a screen reader gets them too. Without a
 * selection there is nothing to show; the header above the chart says what the chart shows. The
 * header is the live region, so the figures are not announced twice.
 */
export function MonthDetails({ month }: Props) {
  const { t } = useTranslation();
  const theme = useAppTheme();
  if (month === null) return null;

  return (
    <View style={[styles.card, cardSurface(theme)]}>
      <Text
        variant="titleSmall"
        accessibilityRole="header"
        style={{ color: theme.colors.onSurface }}
      >
        {joinDetails([
          formatMonthKey(month.month),
          t("yearChart.refuelings", { count: month.refuelingCount }),
        ])}
      </Text>
      {YEAR_METRICS.map((metric) => {
        const value = metricValue(month, metric);
        const spokenKey = METRIC_SPOKEN_LABEL_KEY[metric];
        return (
          <DetailRow
            key={metric}
            label={translate(METRIC_LABEL_KEY[metric])}
            spokenLabel={spokenKey && translate(spokenKey)}
            value={formatMetric(metric, value)}
            valueLabel={speakMetric(metric, value)}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: spacing("space-4"), borderRadius: radius("radius-md") },
});
