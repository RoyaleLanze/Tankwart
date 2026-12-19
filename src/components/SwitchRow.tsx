import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { Switch, Text, TouchableRipple } from "react-native-paper";

import { sizes, spacing, useAppTheme } from "@/lib/theme";

export type SwitchRowProps = {
  /** Visible label, also read by the screen reader. */
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  /** Explains what the switch changes; shown below the label. */
  description?: string;
  /** Padding or gap of the content; the touch area is the whole row either way. */
  contentStyle?: StyleProp<ViewStyle>;
};

/**
 * On/off row: the whole row is the touch target (≥ 48 dp) and a screen reader announces it once,
 * as a switch with its state. A touch on the switch itself and on the row set the same value.
 */
export function SwitchRow({ label, value, onChange, description, contentStyle }: SwitchRowProps) {
  const { colors } = useAppTheme();

  return (
    <TouchableRipple
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={label}
      accessibilityHint={description}
      style={styles.row}
    >
      <View style={[styles.content, contentStyle]}>
        <View style={styles.texts}>
          <Text variant="bodyLarge">{label}</Text>
          {description && (
            <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
              {description}
            </Text>
          )}
        </View>
        <Switch
          value={value}
          onValueChange={onChange}
          // The row is read, not the switch.
          importantForAccessibility="no"
          // Paper's grey off track has no 3:1 contrast on the surface; use theme colors.
          trackColor={{ true: colors.primary, false: colors.outline }}
          thumbColor={value ? colors.onPrimary : colors.surface}
        />
      </View>
    </TouchableRipple>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: sizes("touch-min"), justifyContent: "center" },
  content: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing("space-4"),
  },
  // flexShrink instead of flex: 1, so a menu can derive its width from the content.
  // space-between puts the switch on the right, in a menu as in a form (intended).
  texts: { flexShrink: 1 },
});
