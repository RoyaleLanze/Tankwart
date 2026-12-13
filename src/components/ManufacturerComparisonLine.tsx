import { StyleSheet, View } from "react-native";
import { Icon, Text } from "react-native-paper";

import { spacing, useAppTheme } from "@/lib/theme";

import type { ManufacturerComparisonView } from "./manufacturerComparisonView";

const ICON_SIZE_SMALL = 16;

type Props = { view: ManufacturerComparisonView };

/** "↑ 0,6 L über Herstellerangabe" below the consumption value; arrow and text, not color, carry the meaning. */
export function ManufacturerComparisonLine({ view }: Props) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.line}>
      <Icon source={view.icon} size={ICON_SIZE_SMALL} color={colors.onSurface} />
      <Text variant="labelSmall" style={[styles.text, { color: colors.onSurface }]}>
        {view.text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: "row", alignItems: "flex-start", gap: spacing("space-1") },
  text: { flex: 1 },
});
