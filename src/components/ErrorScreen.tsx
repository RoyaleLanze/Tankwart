import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Icon, Text } from "react-native-paper";

import { HelperText } from "@/components/HelperText";
import { ICON_SIZE_LARGE, spacing, useAppTheme } from "@/lib/theme";

import { WrappingButton } from "./WrappingButton";

const DEFAULT_ICON = "cloud-off-outline";

type Props = {
  /** Material Community icon name; the default says "offline", so pass another for other causes. */
  icon?: string;
  /** Says what failed and what the user can do, e.g. "Prüfe deine Internetverbindung …". */
  message: string;
  onRetry: () => void;
  /** The retry button does nothing while another action (e.g. signing out) is running. */
  retryDisabled?: boolean;
  /** A second problem beside the message, e.g. a failed sign-out; the message stays. */
  secondaryError?: string | null;
  /** A way out besides retrying, e.g. signing out, shown as a text button. `loading`: it is running, a second tap does nothing. */
  secondaryAction?: { label: string; icon?: string; onPress: () => void; loading?: boolean };
};

/** Full-screen error state with a retry button (M15). */
export function ErrorScreen({
  icon = DEFAULT_ICON,
  message,
  onRetry,
  retryDisabled,
  secondaryError,
  secondaryAction,
}: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Icon source={icon} size={ICON_SIZE_LARGE} color={colors.onSurfaceVariant} />
      <Text variant="bodyLarge" style={styles.message} accessibilityLiveRegion="polite">
        {message}
      </Text>
      {secondaryError && (
        <HelperText type="error" accessibilityLiveRegion="assertive">
          {secondaryError}
        </HelperText>
      )}
      <WrappingButton
        mode="contained"
        label={t("common.retry")}
        onPress={onRetry}
        disabled={retryDisabled}
      />
      {secondaryAction && (
        <WrappingButton
          mode="text"
          label={secondaryAction.label}
          icon={secondaryAction.icon}
          onPress={secondaryAction.onPress}
          loading={secondaryAction.loading}
        />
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
});
