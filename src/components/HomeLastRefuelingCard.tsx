import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Icon, Text, TouchableRipple } from "react-native-paper";

import type { Refueling } from "@/features/refuelings/types";
import { formatDayShort, formatEuro, formatLiters, joinDetails, toSpokenText } from "@/lib/format";
import { ICON_SIZE, radius, spacing, useAppTheme } from "@/lib/theme";

/** design-system.md: touch targets at least 48 dp. */
const MIN_TOUCH_HEIGHT = 48;

type Props = {
  refueling: Refueling;
  onPress: () => void;
};

/** "Letzte Betankung" on the home screen: station, date · liters and total, opens the entry. */
export function HomeLastRefuelingCard({ refueling, onPress }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const date = formatDayShort(refueling.refueledOn);
  const liters = formatLiters(refueling.volumeMl);
  const total = formatEuro(refueling.totalCents);
  const label = toSpokenText(
    t("home.lastRefuelingLabel", { station: refueling.stationName, date, liters, total }),
  );

  return (
    <TouchableRipple
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={t("home.lastRefuelingHint")}
      style={[styles.card, { backgroundColor: colors.surfaceVariant }]}
    >
      <View style={styles.row}>
        <View style={styles.texts}>
          <Text variant="labelSmall" style={{ color: colors.onSurface }}>
            {t("home.lastRefueling")}
          </Text>
          <Text variant="titleMedium" numberOfLines={2} style={{ color: colors.onSurface }}>
            {refueling.stationName}
          </Text>
          <Text variant="bodyMedium" style={{ color: colors.onSurface }}>
            {joinDetails([date, liters])}
          </Text>
        </View>
        <Text variant="titleMedium" style={{ color: colors.onSurface }}>
          {total}
        </Text>
        <Icon source="chevron-right" size={ICON_SIZE} color={colors.onSurface} />
      </View>
    </TouchableRipple>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius("radius-md"), overflow: "hidden" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing("space-3"),
    minHeight: MIN_TOUCH_HEIGHT,
    padding: spacing("space-3"),
  },
  texts: { flex: 1, gap: spacing("space-1") },
});
