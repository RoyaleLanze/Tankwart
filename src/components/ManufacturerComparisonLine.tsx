import { StyleSheet } from "react-native";
import { Icon, Text } from "react-native-paper";

import { spacing, useAppTheme } from "@/lib/theme";

import type { ManufacturerComparisonView } from "./manufacturerComparisonView";

const ICON_SIZE_SMALL = 16;

type Props = { view: ManufacturerComparisonView };

/**
 * "↑ 0,6 L über Herstellerangabe" below the consumption value; arrow and text, not color, carry
 * the meaning. The icon sits inside the text, so a wrapped line can use the full width of the narrow tile.
 */
export function ManufacturerComparisonLine({ view }: Props) {
  const { colors } = useAppTheme();
  return (
    <Text variant="labelSmall" style={[styles.line, { color: colors.onSurface }]}>
      <Icon source={view.icon} size={ICON_SIZE_SMALL} color={colors.onSurface} /> {view.text}
    </Text>
  );
}

const styles = StyleSheet.create({
  line: { marginTop: spacing("space-1") },
});
