import { useTranslation } from "react-i18next";
import { FlatList, StyleSheet, View } from "react-native";
import { Icon, Text } from "react-native-paper";

import { StationCard } from "@/components/StationCard";
import { PRICE_SOURCE_TEXT } from "@/features/stations/messages";
import type { FuelType, Station } from "@/features/stations/types";
import { FUEL_TYPE_LABELS } from "@/features/vehicles/messages";
import { formatFetchedAt } from "@/lib/format";
import { ICON_SIZE, radius, spacing, useAppTheme } from "@/lib/theme";

type Props = {
  stations: readonly Station[];
  fuelType: FuelType;
  radiusKm: number;
  fetchedAt: Date;
  /** The position is only approximate: shows a hint above the list. */
  approximate: boolean;
};

/** The sorted stations with what the list shows (fuel, radius), a hint, fetch time and source (M9). */
export function StationsList({ stations, fuelType, radiusKm, fetchedAt, approximate }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const subtle = { color: colors.onSurfaceVariant };

  return (
    <FlatList
      data={stations}
      keyExtractor={(station) => station.id}
      renderItem={({ item }) => <StationCard station={item} fuelType={fuelType} />}
      contentContainerStyle={styles.list}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text variant="titleMedium">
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
      }
      ListFooterComponent={
        <View style={styles.footer}>
          <Text variant="bodySmall" style={subtle}>
            {formatFetchedAt(fetchedAt)}
          </Text>
          <Text variant="bodySmall" style={subtle}>
            {PRICE_SOURCE_TEXT}
          </Text>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing("space-3"), padding: spacing("space-4") },
  header: { gap: spacing("space-3") },
  hint: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing("space-3"),
    padding: spacing("space-3"),
    borderRadius: radius("radius-md"),
  },
  hintText: { flex: 1 },
  footer: { gap: spacing("space-1"), paddingTop: spacing("space-2") },
});
