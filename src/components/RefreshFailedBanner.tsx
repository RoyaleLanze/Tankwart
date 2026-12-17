import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, StyleSheet } from "react-native";
import { Button, Icon, Surface, Text } from "react-native-paper";

import { ICON_SIZE, sizes, spacing, useAppTheme } from "@/lib/theme";

/** Narrower than this, the message would be squeezed, so the button wraps below it. */
const MESSAGE_MIN_WIDTH = 160;
const DEFAULT_ICON = "cloud-off-outline";

type Props = {
  /** What went wrong and what the user sees instead, already translated. */
  message: string;
  onRetry: () => void;
  /** A retry is running: the button is disabled and shows a spinner, so a second tap does nothing. */
  retrying?: boolean;
  /** Material Community icon name; the default says "offline". */
  icon?: string;
  /** A way out besides retrying, e.g. signing out; wraps below the message like the retry button. */
  secondaryAction?: { label: string; onPress: () => void; loading?: boolean };
};

/**
 * Non-blocking notice above a list that stays visible: reloading failed, the old data is shown (M15).
 * One row (icon, message, button) instead of Paper's Banner, which stacks the button under the
 * message with a 40 dp icon and several margins and ends up about 137 dp high.
 */
export function RefreshFailedBanner({
  message,
  onRetry,
  retrying = false,
  icon = DEFAULT_ICON,
  secondaryAction,
}: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const wasRetrying = useRef(retrying);
  useEffect(() => {
    // A retry that ended with the banner still up: the message does not change, so the live
    // region of the text stays silent and nothing else would say that it failed again.
    // Nothing is said on mount or when it unmounts.
    if (wasRetrying.current && !retrying) AccessibilityInfo.announceForAccessibility(message);
    wasRetrying.current = retrying;
  }, [retrying, message]);
  return (
    <Surface elevation={1} style={styles.row}>
      <Icon source={icon} size={ICON_SIZE} color={colors.onSurfaceVariant} />
      {/* Live region on the message only: the button changes while retrying must not be read out. */}
      <Text
        variant="bodyMedium"
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={styles.message}
      >
        {message}
      </Text>
      <Button
        compact
        icon="refresh" // same slot as the spinner: the button keeps its width while retrying
        loading={retrying}
        disabled={retrying}
        onPress={onRetry}
        style={styles.button}
        contentStyle={styles.action}
      >
        {t("common.retry")}
      </Button>
      {secondaryAction && (
        <Button
          compact
          loading={secondaryAction.loading}
          disabled={secondaryAction.loading}
          onPress={secondaryAction.onPress}
          style={styles.button}
          contentStyle={styles.action}
        >
          {secondaryAction.label}
        </Button>
      )}
    </Surface>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: spacing("space-3"),
    rowGap: spacing("space-1"),
    paddingLeft: spacing("space-4"),
    paddingRight: spacing("space-2"),
    paddingVertical: spacing("space-1"),
  },
  message: { flex: 1, minWidth: MESSAGE_MIN_WIDTH },
  // Wrapped below the message at a large font, the button stays at the right edge.
  button: { marginLeft: "auto" },
  // Paper's text button is 40 dp high; the touch target must be at least touch-min.
  action: { minHeight: sizes("touch-min") },
});
