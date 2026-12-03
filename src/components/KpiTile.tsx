import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";
import { Text } from "react-native-paper";

import { toSpokenText } from "@/lib/format";
import { radius, spacing, typeStyle, useAppTheme } from "@/lib/theme";

type Props = {
  /** Includes the period, e.g. "Ø-Preis (Monat)". */
  label: string;
  /** Spoken instead of the label where it is read badly (e.g. the "Ø" sign); default: the label. */
  spokenLabel?: string;
  /** The formatted number, or a dash without data. */
  value: string;
  /** Shown smaller below the value; without data the short reason for the dash. */
  unit?: string;
  /** Spoken instead of the value and unit, e.g. when there is none. */
  spokenValue?: string;
  /** Placement in the parent, e.g. equal widths in a row. */
  style?: StyleProp<ViewStyle>;
};

/** Key figure tile on surface-variant (design-system.md → KpiTile); label on top, value and unit at the bottom. */
export function KpiTile({
  label,
  spokenLabel = label,
  value,
  unit,
  spokenValue = `${value} ${unit ?? ""}`.trim(),
  style,
}: Props) {
  const { colors } = useAppTheme();
  // on-surface, not on-surface-variant: the latter misses 4.5:1 on surface-variant.
  const color = { color: colors.onSurface };

  return (
    <View
      style={[styles.tile, { backgroundColor: colors.surfaceVariant }, style]}
      accessible
      accessibilityLabel={toSpokenText(`${spokenLabel}: ${spokenValue}`)}
    >
      <Text variant="labelSmall" style={color}>
        {label}
      </Text>
      <View>
        <Text style={[styles.value, typeStyle("kpi-value"), color]}>{value}</Text>
        {unit !== undefined && (
          <Text variant="labelSmall" style={color}>
            {unit}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    // Label on top, value block at the bottom: the values line up across the tiles.
    justifyContent: "space-between",
    gap: spacing("space-2"),
    padding: spacing("space-3"),
    borderRadius: radius("radius-md"),
  },
  value: { fontVariant: ["tabular-nums"] },
});
