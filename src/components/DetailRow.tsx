import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

import { sizes, spacing, useAppTheme } from "@/lib/theme";

type Props = {
  label: string;
  /** Plain text, or a component such as the price tag. */
  value: ReactNode;
};

/** One fact of a detail screen: label at the start, value at the end. */
export function DetailRow({ label, value }: Props) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.row}>
      <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
        {label}
      </Text>
      {typeof value === "string" ? (
        <Text variant="bodyLarge" style={styles.value}>
          {value}
        </Text>
      ) : (
        value
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing("space-4"),
    minHeight: sizes("touch-min"),
  },
  value: { flexShrink: 1, textAlign: "right" },
});
