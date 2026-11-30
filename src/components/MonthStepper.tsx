import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { IconButton, Text } from "react-native-paper";

import { radius, sizes, spacing, useAppTheme } from "@/lib/theme";

type Props = {
  /** Role of the month, e.g. "Vergleichsmonat"; also names the buttons for the screen reader. */
  label: string;
  /** The chosen month, already formatted. */
  month: string;
  canMoveLater: boolean;
  onMove: (offset: number) => void;
};

/** Picks a month with a button for the month before and after: caption on top, month between the arrows. */
export function MonthStepper({ label, month, canMoveLater, onMove }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();

  return (
    <View style={styles.stepper}>
      <Text variant="labelLarge" style={{ color: colors.onSurfaceVariant }}>
        {label}
      </Text>
      <View style={styles.row}>
        <IconButton
          icon="chevron-left"
          style={styles.button}
          accessibilityLabel={t("comparison.earlierMonth", { label })}
          onPress={() => onMove(-1)}
        />
        <Text variant="titleMedium" style={styles.month} accessibilityLiveRegion="polite">
          {month}
        </Text>
        <IconButton
          icon="chevron-right"
          style={styles.button}
          disabled={!canMoveLater}
          accessibilityLabel={t("comparison.laterMonth", { label })}
          onPress={() => onMove(1)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: { gap: spacing("space-1") },
  row: { flexDirection: "row", alignItems: "center" },
  month: { flex: 1, textAlign: "center" },
  // Paper's icon button is 40 dp: sized to touch-min like the buttons of the app bar.
  button: {
    margin: 0,
    width: sizes("touch-min"),
    height: sizes("touch-min"),
    borderRadius: radius("radius-full"),
  },
});
