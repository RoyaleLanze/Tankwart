import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

import { spacing, useAppTheme } from "@/lib/theme";

import { DetailIcon } from "./DetailIcon";
import type { ManufacturerComparisonView } from "./manufacturerComparisonView";

type Props = { view: ManufacturerComparisonView };

/**
 * "↑ 0,6 L/100 km" with "über Hersteller" below, as an annotation under a consumption tile.
 * Arrow and text, not color, carry the meaning; the tile's spoken label says it in full.
 */
export function ManufacturerComparisonLine({ view }: Props) {
  const { colors } = useAppTheme();
  const color = { color: colors.onSurface };
  return (
    <View style={styles.line}>
      <DetailIcon source={view.icon} color={colors.onSurface} />
      <View style={styles.texts}>
        {view.amount !== null && (
          <Text variant="labelSmall" style={[styles.amount, color]}>
            {view.amount}
          </Text>
        )}
        <Text variant="labelSmall" style={color}>
          {view.label}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: "row", alignItems: "flex-start", gap: spacing("space-1") },
  texts: { flexShrink: 1 },
  amount: { fontVariant: ["tabular-nums"] },
});
