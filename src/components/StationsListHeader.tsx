import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Icon, Text } from "react-native-paper";

import type { FuelType } from "@/features/stations/types";
import { FUEL_TYPE_LABELS } from "@/features/vehicles/messages";
import { ICON_SIZE, radius, spacing, useAppTheme } from "@/lib/theme";

type Props = {
  fuelType: FuelType;
  radiusKm: number;
  /** The position is only approximate: shows a hint below the summary. */
  approximate: boolean;
};

/** Top of the stations list: what the list shows (fuel, radius, order) and the approximate-position hint. */
export function StationsListHeader({ fuelType, radiusKm, approximate }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();

  return (
    <View style={styles.header}>
      <Text variant="titleMedium" accessibilityRole="header">
        {t("stations.summary", { fuel: FUEL_TYPE_LABELS[fuelType], radius: radiusKm })}
      </Text>
      {approximate && (
        <View style={[styles.hint, { backgroundColor: colors.primaryContainer }]}>
          <Icon
            source="map-marker-alert-outline"
            size={ICON_SIZE}
            color={colors.onPrimaryContainer}
          />
          <Text
            variant="bodyMedium"
            style={[styles.hintText, { color: colors.onPrimaryContainer }]}
          >
            {t("stations.location.approximate")}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing("space-3") },
  hint: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing("space-3"),
    padding: spacing("space-3"),
    borderRadius: radius("radius-md"),
  },
  hintText: { flex: 1 },
});
