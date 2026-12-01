import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, StyleSheet } from "react-native";
import { Banner } from "react-native-paper";

import { sizes } from "@/lib/theme";

type Props = {
  /** What went wrong and what the user sees instead, already translated. */
  message: string;
  onRetry: () => void;
  /** A retry is running: the button is disabled and shows a spinner, so a second tap does nothing. */
  retrying?: boolean;
};

/** Non-blocking notice above a list that stays visible: reloading failed, the old data is shown (M15). */
export function RefreshFailedBanner({ message, onRetry, retrying = false }: Props) {
  const { t } = useTranslation();
  const wasRetrying = useRef(retrying);
  useEffect(() => {
    // A retry that ended with the banner still up: the message does not change, so a screen
    // reader would not say that it failed again. Nothing is said on mount or when it unmounts.
    if (wasRetrying.current && !retrying) AccessibilityInfo.announceForAccessibility(message);
    wasRetrying.current = retrying;
  }, [retrying, message]);
  return (
    <Banner
      visible
      accessibilityLiveRegion="polite"
      icon="cloud-off-outline"
      actions={[
        {
          label: t("common.retry"),
          onPress: onRetry,
          loading: retrying,
          disabled: retrying,
          contentStyle: styles.action,
        },
      ]}
    >
      {message}
    </Banner>
  );
}

const styles = StyleSheet.create({
  // Paper's text button is 40 dp high; the touch target must be at least touch-min.
  action: { minHeight: sizes("touch-min") },
});
