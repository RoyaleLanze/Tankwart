import { StyleSheet, View } from "react-native";
import { Icon, Text } from "react-native-paper";

import { spacing, useAppTheme } from "@/lib/theme";

/** Size of the icon before the error; matches the hint text (as in FormTextField). */
const ICON_SIZE = 16;

type Props = {
  /** Explains the three amount fields, e.g. that the app computes the third. */
  hint: string;
  /** Replaces the hint while too few amounts are given, after a failed save. */
  error?: string;
};

/**
 * Hint above volume, price and total, and the one place for their shared "too few values" error.
 * The error has an icon, so it never relies on its color alone.
 */
export function AmountsHint({ hint, error }: Props) {
  const { colors } = useAppTheme();
  const color = error ? colors.error : colors.onSurfaceVariant;
  return (
    // Always mounted: a live region only announces changes below a node that exists.
    <View accessibilityLiveRegion="polite" style={styles.row}>
      {error ? (
        <View importantForAccessibility="no">
          <Icon source="alert-circle-outline" size={ICON_SIZE} color={color} />
        </View>
      ) : null}
      <Text variant="bodySmall" style={[styles.text, { color }]}>
        {error ?? hint}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing("space-1"),
  },
  text: {
    flex: 1,
  },
});
