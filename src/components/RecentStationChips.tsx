import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Chip } from "react-native-paper";

import type { RecentStationsModel } from "@/features/refuelings/types";
import { CHIP_HIT_SLOP, spacing, useAppTheme } from "@/lib/theme";

/**
 * Quick picks for the station field: the latest stations of the vehicle. Wraps instead of being
 * cut off (design-system.md → Chip); without stations there is no row at all.
 */
export function RecentStationChips({ stations, onPick }: RecentStationsModel) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  if (stations.length === 0) return null;

  return (
    <View accessibilityLabel={t("refuelingForm.recentStations")} style={styles.chips}>
      {stations.map((station) => (
        <Chip
          key={station.stationName}
          mode="outlined"
          icon="history"
          style={{ backgroundColor: colors.background }}
          onPress={() => onPick(station)}
          hitSlop={CHIP_HIT_SLOP}
          accessibilityRole="button"
          accessibilityLabel={t("refuelingForm.recentStation", { name: station.stationName })}
        >
          {station.stationName}
        </Chip>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing("space-2") },
});
