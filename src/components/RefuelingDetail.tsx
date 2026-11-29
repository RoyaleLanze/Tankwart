import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";
import { Divider, Text } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";

import type { RefuelingConsumption } from "@/features/refuelings/logic/consumption";
import type { Refueling } from "@/features/refuelings/types";
import { formatDate, formatEuro, formatKm, formatLiters } from "@/lib/format";
import { spacing, useAppTheme } from "@/lib/theme";

import { ConsumptionSummary } from "./ConsumptionSummary";
import { DetailRow } from "./DetailRow";
import { PriceTag } from "./PriceTag";
import { ReceiptPreview } from "./ReceiptPreview";

type Props = {
  refueling: Refueling;
  consumption: RefuelingConsumption | undefined;
  /** The receipt photo; null without one. */
  receipt: { uri: string | null; isLoading: boolean; loadFailed: boolean } | null;
};

/** All facts of one refueling (mockup 7.6): station, amounts, consumption and receipt photo. */
export function RefuelingDetail({ refueling, consumption, receipt }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();

  return (
    <SafeAreaView edges={["bottom"]} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View>
          <Text variant="titleLarge" accessibilityRole="header">
            {refueling.stationName}
          </Text>
          {refueling.stationAddress && (
            <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
              {refueling.stationAddress}
            </Text>
          )}
        </View>
        <View>
          <DetailRow label={t("refuelingDetail.date")} value={formatDate(refueling.refueledOn)} />
          <DetailRow label={t("refuelingDetail.odometer")} value={formatKm(refueling.odometerKm)} />
          <DetailRow label={t("refuelingDetail.volume")} value={formatLiters(refueling.volumeMl)} />
          <DetailRow
            label={t("refuelingDetail.pricePerLiter")}
            value={<PriceTag pricePerLiterTenthCents={refueling.pricePerLiterTenthCents} />}
          />
          <DetailRow label={t("refuelingDetail.total")} value={formatEuro(refueling.totalCents)} />
          <DetailRow
            label={t("refuelingDetail.kind")}
            value={t(
              refueling.isFullTank ? "refuelingDetail.fullTank" : "refuelingDetail.partialTank",
            )}
          />
          {refueling.note && <DetailRow label={t("refuelingDetail.note")} value={refueling.note} />}
        </View>
        <Divider />
        <ConsumptionSummary consumption={consumption} />
        {receipt && (
          <View style={styles.receipt}>
            <Text variant="titleSmall" accessibilityRole="header">
              {t("refuelingDetail.receipt")}
            </Text>
            <ReceiptPreview key={receipt.uri ?? "none"} {...receipt} />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: spacing("space-4"), gap: spacing("space-4") },
  receipt: { gap: spacing("space-2") },
});
