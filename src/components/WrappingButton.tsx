import type { ComponentProps } from "react";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";
import { Icon, Text, TouchableRipple } from "react-native-paper";

import { ICON_SIZE, radius, sizes, spacing, useAppTheme } from "@/lib/theme";

type Props = {
  mode: "contained" | "outlined" | "text";
  label: string;
  icon?: ComponentProps<typeof Icon>["source"];
  selected?: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
};

/**
 * Button whose label wraps. Paper's Button and SegmentedButtons fix the label to one line, so it
 * is cut off at a large system font (issue #55). Same look, at least 48 dp high.
 */
export function WrappingButton({ mode, label, icon, selected, onPress, style }: Props) {
  const { colors } = useAppTheme();
  const filled = mode === "contained";
  const color = filled ? colors.onPrimary : colors.primary;

  return (
    <TouchableRipple
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={selected === undefined ? undefined : { selected }}
      borderless
      style={[
        styles.button,
        style,
        filled && { backgroundColor: colors.primary },
        mode === "outlined" && { borderWidth: 1, borderColor: colors.outline },
      ]}
    >
      <View style={styles.content}>
        {icon ? <Icon source={icon} size={ICON_SIZE} color={color} /> : null}
        <Text variant="labelLarge" style={[styles.label, { color }]}>
          {label}
        </Text>
      </View>
    </TouchableRipple>
  );
}

const styles = StyleSheet.create({
  // maxWidth: with alignSelf "flex-start" a wrapping label would else widen the button past its parent.
  button: { borderRadius: radius("radius-full"), maxWidth: "100%" },
  content: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing("space-2"),
    minHeight: sizes("touch-min"),
    paddingHorizontal: spacing("space-4"),
    paddingVertical: spacing("space-2"),
  },
  label: { flexShrink: 1, textAlign: "center" },
});
