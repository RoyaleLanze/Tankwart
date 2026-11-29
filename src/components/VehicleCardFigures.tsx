import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

import type { VehicleFiguresState } from "@/features/vehicles/logic/vehicleFigures";
import { formatConsumption, formatKm } from "@/lib/format";
import { i18n } from "@/lib/i18n";
import { spacing, useAppTheme } from "@/lib/theme";

type Props = { state: VehicleFiguresState };

/** The two texts of the card. Without a loaded list neither value is known: both show the state. */
function figureTexts(state: VehicleFiguresState): { odometer: string; average: string } {
  if (state.status !== "ready") {
    const text = i18n.t(`vehicles.figures.${state.status}`);
    return { odometer: text, average: text };
  }
  const { odometerKm, averageMlPer100Km } = state.figures;
  return {
    odometer: formatKm(odometerKm),
    average:
      averageMlPer100Km === null
        ? i18n.t("vehicles.figures.tooFewFullTanks")
        : formatConsumption(averageMlPer100Km),
  };
}

/**
 * Odometer and average consumption on a vehicle card (mockup 7.10). While the refuelings load
 * or fail, a text takes the place of the values, so the card keeps its size and the list works.
 */
export function VehicleCardFigures({ state }: Props) {
  const { t } = useTranslation();
  const { odometer, average } = figureTexts(state);

  return (
    <View style={styles.row}>
      <Figure label={t("vehicles.figures.odometer")} value={odometer} />
      <Figure label={t("vehicles.figures.average")} value={average} />
    </View>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.figure} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text variant="labelSmall" style={{ color: colors.onSurfaceVariant }}>
        {label}
      </Text>
      <Text variant="titleSmall" style={{ color: colors.onSurface }}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: spacing("space-4"),
  },
  figure: {
    flex: 1,
  },
});
