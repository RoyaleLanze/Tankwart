import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

import { radius, spacing, useAppTheme } from "@/lib/theme";

type Props = {
  /** Includes the period, e.g. "Ø-Preis (Monat)". */
  label: string;
  /** The formatted value with its unit, or a dash without data. */
  value: string;
  /** Spoken instead of the value, e.g. when there is none. */
  spokenValue?: string;
};

/** Key figure tile on surface-variant (design-system.md → KpiTile); label above, value below. */
export function KpiTile({ label, value, spokenValue = value }: Props) {
  const { colors } = useAppTheme();

  return (
    <View
      style={[styles.tile, { backgroundColor: colors.surfaceVariant }]}
      accessible
      accessibilityLabel={`${label}: ${spokenValue}`}
    >
      {/* on-surface, not on-surface-variant: the latter misses 4.5:1 on surface-variant. */}
      <Text variant="labelSmall" style={{ color: colors.onSurface }}>
        {label}
      </Text>
      <Text variant="titleMedium" style={[styles.value, { color: colors.onSurface }]}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    gap: spacing("space-1"),
    padding: spacing("space-3"),
    borderRadius: radius("radius-md"),
  },
  value: { fontVariant: ["tabular-nums"] },
});
