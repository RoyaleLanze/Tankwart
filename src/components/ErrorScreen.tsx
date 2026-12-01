import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Button, Icon, Text } from "react-native-paper";

import { ICON_SIZE_LARGE, sizes, spacing, useAppTheme } from "@/lib/theme";

type Props = {
  /** Says what failed and what the user can do, e.g. "Prüfe deine Internetverbindung …". */
  message: string;
  onRetry: () => void;
  /** A way out besides retrying, e.g. signing out, shown as a text button. `loading`: it is running, a second tap does nothing. */
  secondaryAction?: { label: string; onPress: () => void; loading?: boolean };
};

/** Full-screen error state with a retry button (M15). */
export function ErrorScreen({ message, onRetry, secondaryAction }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Icon source="cloud-off-outline" size={ICON_SIZE_LARGE} color={colors.onSurfaceVariant} />
      <Text variant="bodyLarge" style={styles.message} accessibilityLiveRegion="polite">
        {message}
      </Text>
      <Button mode="contained" onPress={onRetry} contentStyle={styles.buttonContent}>
        {t("common.retry")}
      </Button>
      {secondaryAction && (
        <Button
          mode="text"
          onPress={secondaryAction.onPress}
          loading={secondaryAction.loading}
          disabled={secondaryAction.loading}
          contentStyle={styles.buttonContent}
        >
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
