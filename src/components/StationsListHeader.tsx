import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";
import { ApproximateLocationHint } from "@/components/ApproximateLocationHint";
import type { StationsSelection } from "@/features/stations/types";
import { FUEL_TYPE_LABELS } from "@/features/vehicles/messages";
import { spacing } from "@/lib/theme";

type Props = {
  selection: StationsSelection;
  /** The position is only approximate: shows a hint below the chips. */
  approximate: boolean;
  /** The chips, between summary and hint. */
  children: ReactNode;
};

/** Top of the stations list: what the list shows (fuel, radius, order), the chips and the approximate-position hint. */
export function StationsListHeader({ selection, approximate, children }: Props) {
  const { t } = useTranslation();
  const { fuelType, radiusKm, sortOrder } = selection;
  return (
    <View style={styles.header}>
      <Text variant="titleMedium" accessibilityRole="header">
        {t("stations.summary", {
          fuel: FUEL_TYPE_LABELS[fuelType],
          radius: radiusKm,
          order: t(`stations.orderSummary.${sortOrder}`),
        })}
      </Text>
      {children}
      {approximate && <ApproximateLocationHint />}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing("space-3") },
});
