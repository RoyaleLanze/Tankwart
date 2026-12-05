import { StyleSheet, View } from "react-native";
import { Switch, Text, TouchableRipple } from "react-native-paper";

import { sizes, spacing, useAppTheme } from "@/lib/theme";

type Props = {
  title: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
};

/**
 * On/off entry of a Menu: the whole row is the touch target (≥ 48 dp) and a screen reader
 * announces it as a switch with its state. The switch itself is hidden from TalkBack, like in
 * FormSwitch, so the row is read once.
 */
export function MenuSwitchRow({ title, value, onValueChange }: Props) {
  const { colors } = useAppTheme();

  return (
    <TouchableRipple
      onPress={() => onValueChange(!value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={title}
      style={styles.row}
    >
      <View style={styles.content}>
        <Text variant="bodyLarge" style={styles.title}>
          {title}
        </Text>
        <Switch
          value={value}
          onValueChange={onValueChange}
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
    gap: spacing("space-3"),
    paddingVertical: spacing("space-2"),
    paddingHorizontal: spacing("space-4"),
  },
  title: { flexShrink: 1 },
});
