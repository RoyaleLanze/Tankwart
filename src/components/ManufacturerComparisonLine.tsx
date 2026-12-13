import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

import { spacing, useAppTheme } from "@/lib/theme";

import { DetailIcon } from "./DetailIcon";
import type { ManufacturerComparisonView } from "./manufacturerComparisonView";

/** The amount shrinks down to this share of its size before it would break in the narrow tile. */
const MIN_AMOUNT_FONT_SCALE = 0.8;

type Props = { view: ManufacturerComparisonView };

/**
 * "↑ 0,6 L/100 km" with "über Hersteller" below, as an annotation under a consumption tile; when
 * the average matches there is no amount, the arrow stands before the short text.
 * Arrow and text, not color, carry the meaning; the tile's spoken label says it in full.
 */
export function ManufacturerComparisonLine({ view }: Props) {
  const { colors } = useAppTheme();
  const color = { color: colors.onSurface };
  const { amount, label } = view;
  return (
    <View>
      <View style={styles.line}>
        <DetailIcon source={view.icon} color={colors.onSurface} />
        <Text
          variant="labelSmall"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={MIN_AMOUNT_FONT_SCALE}
          style={[styles.amount, color]}
        >
          {amount ?? label}
        </Text>
      </View>
      {amount !== null && (
        <Text variant="labelSmall" style={color}>
          {label}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: "row", alignItems: "center", gap: spacing("space-1") },
  amount: { flexShrink: 1, fontVariant: ["tabular-nums"] },
});
