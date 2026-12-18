import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";
import { Divider, Text } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";

import type { RefuelingConsumption } from "@/features/refuelings/logic/consumption";
import type { ConsumptionInsight } from "@/features/refuelings/logic/consumptionTrend";
import type { ListedRefueling } from "@/features/refuelings/types";
import {
  formatDate,
  formatEuro,
  formatEuroSpoken,
  formatKm,
  formatKmSpoken,
  formatLiters,
  formatPricePerLiterSpoken,
} from "@/lib/format";
import { spacing, useAppTheme } from "@/lib/theme";

import { ConsumptionSummary } from "./ConsumptionSummary";
import { DetailRow } from "./DetailRow";
import { PriceTag } from "./PriceTag";
import { ReceiptViewer } from "./ReceiptViewer";
import { SyncStateNotice } from "./SyncStateNotice";

type Props = {
  refueling: ListedRefueling;
  consumption: RefuelingConsumption | undefined;
  insight: ConsumptionInsight | undefined;
  /** The receipt photo; null without one. */
  receipt: { uri: string | null; isLoading: boolean; loadFailed: boolean } | null;
  /** What to do with a refueling whose send failed, below its state. */
  syncActions?: ReactNode;
};

/** All facts of one refueling (mockup 7.6): station, amounts, consumption and receipt photo. */
export function RefuelingDetail(props: Props) {
  const { refueling, consumption, insight, receipt, syncActions } = props;
  const { t } = useTranslation();
  const { colors } = useAppTheme();

  return (
    <SafeAreaView edges={["bottom"]} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        {refueling.syncState ? (
          <SyncStateNotice
            syncState={refueling.syncState}
            syncError={refueling.syncError ?? null}
          />
        ) : null}
        {syncActions}
        <View>
          <Text variant="titleLarge" accessibilityRole="header">
            {refueling.stationName}
          </Text>
          {refueling.stationAddress ? (
            <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
              {refueling.stationAddress}
            </Text>
          ) : null}
        </View>
        <View>
          <DetailRow label={t("refuelingDetail.date")} value={formatDate(refueling.refueledOn)} />
          <DetailRow
            label={t("refuelingDetail.odometer")}
            value={formatKm(refueling.odometerKm)}
            valueLabel={formatKmSpoken(refueling.odometerKm)}
          />
          <DetailRow label={t("refuelingDetail.volume")} value={formatLiters(refueling.volumeMl)} />
          <DetailRow
            label={t("refuelingDetail.pricePerLiter")}
            value={
              <PriceTag size="md" pricePerLiterTenthCents={refueling.pricePerLiterTenthCents} />
            }
            valueLabel={formatPricePerLiterSpoken(refueling.pricePerLiterTenthCents)}
          />
          <DetailRow
            label={t("refuelingDetail.total")}
            value={formatEuro(refueling.totalCents)}
            valueLabel={formatEuroSpoken(refueling.totalCents)}
          />
          <DetailRow
            label={t("refuelingDetail.kind")}
            value={t(
              refueling.isFullTank ? "refuelingDetail.fullTank" : "refuelingDetail.partialTank",
            )}
          />
        </View>
        {refueling.note ? (
          <View style={styles.block}>
            <Text variant="titleSmall" accessibilityRole="header">
              {t("refuelingDetail.note")}
            </Text>
            <Text variant="bodyLarge">{refueling.note}</Text>
          </View>
        ) : null}
        {consumption ? <Divider /> : null}
        <ConsumptionSummary consumption={consumption} insight={insight} />
        {receipt ? (
          <View style={styles.receipt}>
            <Text variant="titleSmall" accessibilityRole="header">
              {t("refuelingDetail.receipt")}
            </Text>
            <ReceiptViewer {...receipt} />
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: spacing("space-4"), gap: spacing("space-4") },
  block: { gap: spacing("space-1") },
  receipt: { gap: spacing("space-2") },
});
