import type { ReactNode } from "react";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";
import { Icon, Text } from "react-native-paper";

import { toSpokenText } from "@/lib/format";
import { cardSurface, ICON_SIZE, spacing, typeStyle, useAppTheme } from "@/lib/theme";

/** Where the label stands: above the value (default), or below it as on the home screen. */
export type KpiTileLayout = "labelFirst" | "valueFirst";

export type KpiTileProps = {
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
  /** Decorative icon above the content (name from the Paper icon set); not spoken. */
  icon?: string;
  /** Extra content below the unit, e.g. a comparison line; its spoken form goes in `spokenFooter`. */
  footer?: ReactNode;
  spokenFooter?: string;
  layout?: KpiTileLayout;
  /** Placement in the parent, e.g. equal widths in a row. */
  style?: StyleProp<ViewStyle>;
};

/** Key figure tile on a card surface (design-system.md → KpiTile); label on top, value and unit at the bottom. */
export function KpiTile({
  label,
  spokenLabel = label,
  value,
  unit,
  spokenValue = `${value} ${unit ?? ""}`.trim(),
  icon,
  footer,
  spokenFooter,
  layout = "labelFirst",
  style,
}: KpiTileProps) {
  const theme = useAppTheme();
  // Label in on-surface as well (design-system.md → KpiTile).
  const color = { color: theme.colors.onSurface };

  const labelText = (
    <Text variant="labelSmall" style={color}>
      {label}
    </Text>
  );

  return (
    <View
      style={[
        styles.tile,
        layout === "valueFirst" && styles.tileValueFirst,
        cardSurface(theme),
        style,
      ]}
      accessible
      accessibilityLabel={toSpokenText(
        [`${spokenLabel}: ${spokenValue}`, spokenFooter].filter(Boolean).join(". "),
      )}
    >
      {icon !== undefined && <Icon source={icon} size={ICON_SIZE} color={theme.colors.primary} />}
      {layout === "labelFirst" && labelText}
      <View>
        <Text style={[styles.value, typeStyle("kpi-value"), color]}>{value}</Text>
        {unit !== undefined && (
          <Text variant="labelSmall" style={color}>
            {unit}
          </Text>
        )}
        {footer}
      </View>
      {layout === "valueFirst" && labelText}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    // Label on top, value block at the bottom: the values line up across the tiles.
    justifyContent: "space-between",
    gap: spacing("space-2"),
    padding: spacing("space-3"),
  },
  // Icon, value and unit start at the top, so they line up across tiles with a one- or two-line label.
  tileValueFirst: { justifyContent: "flex-start" },
  value: { fontVariant: ["tabular-nums"] },
});
