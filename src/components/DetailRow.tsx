import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

import { toSpokenText } from "@/lib/format";
import { spacing, useAppTheme } from "@/lib/theme";

type Props = {
  label: string;
  /** Plain text, or a component such as the price tag. */
  value: ReactNode;
  /** Spoken instead of the label where it is read badly (e.g. the "Ø" sign); default: the label. */
  spokenLabel?: string;
  /** Spoken value when it differs from the shown one, e.g. the price as "1 Euro 82,5 Cent pro Liter". */
  valueLabel?: string;
};

/** One fact of a detail screen: label at the start, value at the end. Read as one element. */
export function DetailRow({ label, value, spokenLabel = label, valueLabel }: Props) {
  const { colors } = useAppTheme();
  const spokenValue = valueLabel ?? (typeof value === "string" ? value : undefined);

  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={
        spokenValue === undefined ? undefined : toSpokenText(`${spokenLabel}: ${spokenValue}`)
      }
    >
      <Text variant="bodyMedium" style={[styles.label, { color: colors.onSurfaceVariant }]}>
        {label}
      </Text>
      <View testID="detail-row-value" style={styles.value}>
        {typeof value === "string" ? (
          <Text variant="bodyLarge" style={styles.valueText}>
            {value}
          </Text>
        ) : (
          value
        )}
      </View>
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
  // Auto margin keeps the value at the end of its line, also when it wraps below a long label.
  value: { flexShrink: 1, marginLeft: "auto", alignItems: "flex-end" },
  valueText: { textAlign: "right" },
});
