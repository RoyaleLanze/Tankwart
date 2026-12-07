import { StyleSheet, View } from "react-native";
import { IconButton, Text } from "react-native-paper";

import { ICON_BUTTON_TOUCH, spacing, useAppTheme } from "@/lib/theme";

type Props = {
  /** Optional caption above the arrows, e.g. the role of a month: "Vergleichsmonat". */
  label?: string;
  /** The chosen value, already formatted, e.g. "Oktober 2026" or "2026". */
  value: string;
  /** Spoken names of the two buttons. */
  earlierLabel: string;
  laterLabel: string;
  canMoveEarlier?: boolean;
  canMoveLater: boolean;
  onMove: (offset: number) => void;
};

/** Picks a value (month, year) with an arrow for the one before and the one after; the value sits between the arrows. */
export function Stepper({
  label,
  value,
  earlierLabel,
  laterLabel,
  canMoveEarlier = true,
  canMoveLater,
  onMove,
}: Props) {
  const { colors } = useAppTheme();

  return (
    <View style={styles.stepper}>
      {label !== undefined && (
        <Text variant="labelLarge" style={{ color: colors.onSurfaceVariant }}>
          {label}
        </Text>
      )}
      <View style={styles.row}>
        <IconButton
          icon="chevron-left"
          style={ICON_BUTTON_TOUCH}
          disabled={!canMoveEarlier}
          accessibilityLabel={earlierLabel}
          onPress={() => onMove(-1)}
        />
        <Text variant="titleMedium" style={styles.value} accessibilityLiveRegion="polite">
          {value}
        </Text>
        <IconButton
          icon="chevron-right"
          style={ICON_BUTTON_TOUCH}
          disabled={!canMoveLater}
          accessibilityLabel={laterLabel}
          onPress={() => onMove(1)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: { gap: spacing("space-1") },
  row: { flexDirection: "row", alignItems: "center" },
  value: { flex: 1, textAlign: "center" },
});
