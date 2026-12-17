import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Icon, Text } from "react-native-paper";

import type { ManufacturerComparison } from "@/features/stats/logic/manufacturerComparison";
import { ICON_SIZE, spacing, useAppTheme } from "@/lib/theme";

import { manufacturerComparisonView } from "./manufacturerComparisonView";

type Props = {
  /** The average against the manufacturer figure, or null without either of them. */
  comparison: ManufacturerComparison | null;
};

/**
 * "↑ 0,6 L/100 km über Herstellerangabe" as one line with an icon, in the style of the range line;
 * left out without a comparison. Arrow and text, not color, carry the meaning.
 */
export function HomeManufacturerLine({ comparison }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  if (comparison === null) return null;

  const { icon, text, spokenText } = manufacturerComparisonView(comparison, t);
  return (
    <View style={styles.line} accessible accessibilityLabel={spokenText}>
      <Icon source={icon} size={ICON_SIZE} color={colors.primary} />
      <Text variant="bodyMedium" style={styles.text}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: "row", alignItems: "center", gap: spacing("space-2") },
  text: { flex: 1, fontVariant: ["tabular-nums"] },
});
