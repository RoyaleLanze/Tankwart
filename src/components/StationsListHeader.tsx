import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

import { ApproximateLocationHint } from "@/components/ApproximateLocationHint";
import type { FuelType } from "@/features/stations/types";
import { FUEL_TYPE_LABELS } from "@/features/vehicles/messages";
import { spacing } from "@/lib/theme";

type Props = {
  fuelType: FuelType;
  radiusKm: number;
  /** The position is only approximate: shows a hint below the summary. */
  approximate: boolean;
};

/** Top of the stations list: what the list shows (fuel, radius, order) and the approximate-position hint. */
export function StationsListHeader({ fuelType, radiusKm, approximate }: Props) {
  const { t } = useTranslation();

  return (
    <View style={styles.header}>
      <Text variant="titleMedium" accessibilityRole="header">
        {t("stations.summary", { fuel: FUEL_TYPE_LABELS[fuelType], radius: radiusKm })}
      </Text>
      {approximate && <ApproximateLocationHint />}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing("space-3") },
});
