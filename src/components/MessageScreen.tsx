import { StyleSheet, View } from "react-native";
import { Button, Icon, Text } from "react-native-paper";

import { sizes, spacing, useAppTheme } from "@/lib/theme";

type Props = {
  /** Material Community icon name. */
  icon: string;
  /** Says what is missing and what the user can do. */
  message: string;
  /** The one way out, e.g. "Zur Startseite". */
  actionLabel: string;
  onAction: () => void;
};

const ICON_SIZE_LARGE = 48;

/** Full-screen state for something that is not there (empty or not found), with one button (M15). */
export function MessageScreen({ icon, message, actionLabel, onAction }: Props) {
  const { colors } = useAppTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Icon source={icon} size={ICON_SIZE_LARGE} color={colors.onSurfaceVariant} />
      <Text variant="bodyLarge" style={styles.message} accessibilityLiveRegion="polite">
        {message}
      </Text>
      <Button mode="contained" onPress={onAction} contentStyle={styles.buttonContent}>
        {actionLabel}
      </Button>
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
