import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Icon, Text } from "react-native-paper";

import type { StationHighlight } from "@/features/stations/logic/stationHighlight";
import { formatDistance, formatEuro } from "@/lib/format";
import { spacing, useAppTheme } from "@/lib/theme";

const SAVINGS_ICON_SIZE = 18;

type Props = {
  savings: NonNullable<StationHighlight["savings"]>;
  detourIncluded: boolean;
};

/**
 * "↓ Spart 2,00 € inkl. Umweg ggü. Aral, 0,8 km": the arrow and the text carry the meaning, not
 * the color. Without a consumption a neutral note below says the detour is not counted
 * (ADR 0022): a limitation must not look like part of the success.
 */
export function SavingsLine({ savings, detourIncluded }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const { reference } = savings;

  return (
    <View>
      <View style={styles.row}>
        <Icon source="arrow-down" size={SAVINGS_ICON_SIZE} color={colors.successStrong} />
        <Text variant="labelLarge" style={[styles.text, { color: colors.successStrong }]}>
          {t(detourIncluded ? "stationCard.savings" : "stationCard.savingsWithoutDetour", {
            amount: formatEuro(savings.cents),
            name: reference.name,
            distance: formatDistance(reference.distanceMeters),
          })}
        </Text>
      </View>
      {!detourIncluded && (
        <Text variant="bodySmall" style={[styles.note, { color: colors.onSurfaceVariant }]}>
          {t("stationCard.detourNote")}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: spacing("space-1") },
  text: { flex: 1 },
  // Lines up with the savings text, not with the arrow.
  note: { paddingStart: SAVINGS_ICON_SIZE + spacing("space-1") },
});
