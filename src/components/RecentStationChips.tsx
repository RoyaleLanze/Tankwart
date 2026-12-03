import { useMemo } from "react";
import { useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Chip } from "react-native-paper";

import { recentStations } from "@/features/refuelings/logic/recentStations";
import type { RecentStationsModel } from "@/features/refuelings/types";
import { CHIP_HIT_SLOP, spacing, useAppTheme } from "@/lib/theme";

/**
 * Quick picks for the station field: the latest stations of the vehicle without the one that is
 * entered. It watches the name itself, so typing re-renders only this row. Wraps instead of
 * being cut off (design-system.md → Chip); without stations there is no row at all.
 */
export function RecentStationChips({ control, refuelings, onPick }: RecentStationsModel) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const current = useWatch({ control, name: "stationName" });
  const stations = useMemo(() => recentStations(refuelings, current), [refuelings, current]);
  if (stations.length === 0) return null;

  return (
    <View style={styles.chips}>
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
