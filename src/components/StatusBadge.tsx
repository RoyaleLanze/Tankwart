import { StyleSheet, View } from "react-native";
import { Icon, Text } from "react-native-paper";

import { radius, spacing, typeStyle, useAppTheme } from "@/lib/theme";

const BADGE_ICON_SIZE = 16;

export type BadgeTone = "success" | "warning" | "neutral" | "accent";

type Props = {
  /** Material Community icon name. Icon and text carry the meaning, the color only supports it. */
  icon: string;
  label: string;
  tone: BadgeTone;
};

/** Small pill label for a state (design-system.md → Badge). */
export function StatusBadge({ icon, label, tone }: Props) {
  const { colors } = useAppTheme();
  // Neutral uses onSurface, not onSurfaceVariant: on surfaceVariant the latter reaches only 4.0–4.3:1.
  const palette = {
    success: { background: colors.successContainer, foreground: colors.onSuccessContainer },
    warning: { background: colors.warningContainer, foreground: colors.onWarningContainer },
    accent: { background: colors.accent, foreground: colors.onAccent },
    neutral: { background: colors.surfaceVariant, foreground: colors.onSurface },
  }[tone];

  return (
    <View style={[styles.badge, { backgroundColor: palette.background }]}>
      <Icon source={icon} size={BADGE_ICON_SIZE} color={palette.foreground} />
      <Text style={[typeStyle("label-sm"), styles.label, { color: palette.foreground }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    // Keep the pill inside its parent so long labels wrap at large font scales.
    maxWidth: "100%",
    gap: spacing("space-1"),
    paddingVertical: spacing("space-1"),
    paddingHorizontal: spacing("space-2"),
    borderRadius: radius("radius-full"),
  },
  label: { flexShrink: 1 },
});
