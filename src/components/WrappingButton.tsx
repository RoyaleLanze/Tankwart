import type { ComponentProps } from "react";
import { type StyleProp, StyleSheet, type TextStyle, View, type ViewStyle } from "react-native";
import { ActivityIndicator, Icon, Text, TouchableRipple } from "react-native-paper";

import { ICON_SIZE, radius, sizes, spacing, useAppTheme } from "@/lib/theme";

type Mode = "contained" | "tonal" | "outlined" | "text";

type Props = {
  mode: Mode;
  label: string;
  /** Spoken name when the visible label alone is ambiguous, e.g. a short "Verlauf" next to a tab. */
  accessibilityLabel?: string;
  /** What the button does, spoken after its name, e.g. "Öffnet die Karten-App". */
  accessibilityHint?: string;
  icon?: ComponentProps<typeof Icon>["source"];
  /** Part of a single-choice group: announced as a radio button with this state. */
  selected?: boolean;
  disabled?: boolean;
  /** Running: a spinner takes the place of the icon (so the width stays), the button is disabled and busy. */
  loading?: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  /** Overrides the style of the row inside the button, e.g. to fill a button a parent made taller. */
  contentStyle?: StyleProp<ViewStyle>;
  /** Overrides the label text style, e.g. the weight. */
  labelStyle?: StyleProp<TextStyle>;
};

/**
 * Button whose label wraps. Paper's Button and SegmentedButtons fix the label to one line, so it
 * is cut off at a large system font (issue #55). Same look, at least 48 dp high.
 */
export function WrappingButton({
  mode,
  label,
  accessibilityLabel,
  accessibilityHint,
  icon,
  selected,
  disabled: disabledProp,
  loading = false,
  onPress,
  style,
  contentStyle,
  labelStyle,
}: Props) {
  const { colors } = useAppTheme();
  const disabled = disabledProp || loading;
  const palette = {
    contained: { background: colors.primary, content: colors.onPrimary },
    tonal: { background: colors.secondaryContainer, content: colors.onSecondaryContainer },
    outlined: { background: undefined, content: colors.primary },
    text: { background: undefined, content: colors.primary },
  }[mode];
  const color = disabled ? colors.onSurfaceDisabled : palette.content;
  // Filled buttons get Paper's disabled surface; outline and text only dim their content.
  const background = disabled && palette.background ? colors.surfaceDisabled : palette.background;

  return (
    <TouchableRipple
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityRole={selected === undefined ? "button" : "radio"}
      accessibilityState={{
        disabled,
        busy: loading || undefined,
        selected,
        ...(selected === undefined ? {} : { checked: selected }),
      }}
      borderless
      style={[
        styles.button,
        style,
        background && { backgroundColor: background },
        mode === "outlined" && { borderWidth: 1, borderColor: colors.outline },
      ]}
    >
      <View style={[styles.content, mode === "text" && styles.contentText, contentStyle]}>
        {loading ? (
          <ActivityIndicator size={ICON_SIZE} color={color} />
        ) : icon ? (
          <Icon source={icon} size={ICON_SIZE} color={color} />
        ) : null}
        <Text
          variant="labelLarge"
          style={[
            styles.label,
            icon || loading ? styles.labelBesideIcon : styles.labelCentered,
            { color },
            labelStyle,
          ]}
        >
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
  // Text buttons are as compact as Paper's `compact` ones, so place names are not cut earlier.
  contentText: { paddingHorizontal: spacing("space-2") },
  label: { flexShrink: 1 },
  // A wrapped label fills the row. Centered it would leave a gap between icon and text.
  labelCentered: { textAlign: "center" },
  labelBesideIcon: { textAlign: "auto" },
});
