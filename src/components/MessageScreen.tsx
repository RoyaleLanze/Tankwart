import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Icon, Text } from "react-native-paper";

import { sizes, spacing, useAppTheme } from "@/lib/theme";

type Props = {
  /** Material Community icon name. */
  icon: string;
  /** Says what is missing and what the user can do. */
  message: string;
  /** The one way out, e.g. "Zur Startseite"; without both there is no main button. */
  actionLabel?: string;
  onAction?: () => void;
  /** A way out besides the main action, shown as a text button. */
  secondaryAction?: { label: string; onPress: () => void };
  /** Extra content between message and buttons, e.g. a hint. */
  children?: ReactNode;
};

const ICON_SIZE_LARGE = 48;

/** Full-screen state for something that is not there (empty or not found), with one main and an optional second button (M15). */
export function MessageScreen({
  icon,
  message,
  actionLabel,
  onAction,
  secondaryAction,
  children,
}: Props) {
  const { colors } = useAppTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Icon source={icon} size={ICON_SIZE_LARGE} color={colors.onSurfaceVariant} />
      <Text variant="bodyLarge" style={styles.message} accessibilityLiveRegion="polite">
        {message}
      </Text>
      {children}
      {actionLabel && onAction && (
        <Button mode="contained" onPress={onAction} contentStyle={styles.buttonContent}>
          {actionLabel}
        </Button>
      )}
      {secondaryAction && (
        <Button mode="text" onPress={secondaryAction.onPress} contentStyle={styles.buttonContent}>
          {secondaryAction.label}
        </Button>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing("space-4"),
    padding: spacing("space-6"),
  },
  message: {
    textAlign: "center",
  },
  buttonContent: {
    minHeight: sizes("touch-min"),
  },
});
