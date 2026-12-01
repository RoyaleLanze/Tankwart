import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

import { toSpokenText } from "@/lib/format";
import { spacing, useAppTheme } from "@/lib/theme";

type Props = {
  label: string;
  /** Plain text, or a component such as the price tag. */
  value: ReactNode;
  /** Spoken value when it differs from the shown one, e.g. the price as "1 Euro 82,5 Cent pro Liter". */
  valueLabel?: string;
};

/** One fact of a detail screen: label at the start, value at the end. Read as one element. */
export function DetailRow({ label, value, valueLabel }: Props) {
  const { colors } = useAppTheme();
  const spokenValue = valueLabel ?? (typeof value === "string" ? value : undefined);

  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={
        spokenValue === undefined ? undefined : toSpokenText(`${label}: ${spokenValue}`)
      }
    >
      <Text variant="bodyMedium" style={[styles.label, { color: colors.onSurfaceVariant }]}>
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
  // Rows are not tappable, so no 48 dp minimum; the padding sets the rhythm.
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    columnGap: spacing("space-4"),
    paddingVertical: spacing("space-2"),
  },
  label: { flexShrink: 1 },
  value: { flexShrink: 1, textAlign: "right" },
});
