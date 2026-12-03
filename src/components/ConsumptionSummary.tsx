import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

import type { RefuelingConsumption } from "@/features/refuelings/logic/consumption";
import type { ConsumptionInsight } from "@/features/refuelings/logic/consumptionTrend";
import {
  formatConsumption,
  formatKm,
  formatKmSpoken,
  formatLiters,
  formatLitersSpoken,
} from "@/lib/format";
import { spacing, useAppTheme } from "@/lib/theme";

import { insightBadges } from "./insightBadges";
import { StatusBadge } from "./StatusBadge";

type Props = {
  /** Result of the full-tank method for this refueling; undefined shows nothing. */
  consumption: RefuelingConsumption | undefined;
  /** Trend against the vehicle average and best value (#298); undefined shows neither. */
  insight: ConsumptionInsight | undefined;
};

/** The interval consumption of a refueling (M7): the value, or why there is none. */
export function ConsumptionSummary({ consumption, insight }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  if (!consumption) return null;

  const explanation = (text: string, spokenText?: string) => (
    <Text
      variant="bodyMedium"
      accessibilityLabel={spokenText}
      style={{ color: colors.onSurfaceVariant }}
    >
      {text}
    </Text>
  );

  return (
    <View style={styles.summary}>
      <Text variant="titleSmall" accessibilityRole="header">
        {t("refuelingDetail.consumption")}
      </Text>
      {consumption.kind === "interval" && (
        <>
          <Text variant="headlineMedium">{formatConsumption(consumption.mlPer100Km)}</Text>
          {explanation(
            t("refuelingDetail.intervalBasis", {
              distance: formatKm(consumption.distanceKm),
              liters: formatLiters(consumption.volumeMl),
            }),
            t("refuelingDetail.intervalBasis", {
              distance: formatKmSpoken(consumption.distanceKm),
              liters: formatLitersSpoken(consumption.volumeMl),
            }),
          )}
          {insight && (
            <>
              <View style={styles.badges}>
                {insightBadges(insight, t).map((badge) => (
                  <StatusBadge key={badge.label} {...badge} />
                ))}
              </View>
              {explanation(
                t("refuelingDetail.average", {
                  value: formatConsumption(insight.averageMlPer100Km),
                }),
              )}
            </>
          )}
        </>
      )}
      {consumption.kind === "start" && (
        <>
          <StatusBadge icon="flag-outline" label={t("refuelingDetail.startLabel")} tone="neutral" />
          {explanation(t("refuelingDetail.start"))}
        </>
      )}
      {/* No badge: the row "Art" above already says it is a partial refueling. */}
      {consumption.kind === "partial" && explanation(t("refuelingDetail.partial"))}
      {consumption.kind === "notCounted" && (
        <>
          <StatusBadge icon="minus-circle-outline" label={t("history.notCounted")} tone="neutral" />
          {explanation(t("refuelingDetail.notCounted"))}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  summary: { gap: spacing("space-2") },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: spacing("space-1") },
});
