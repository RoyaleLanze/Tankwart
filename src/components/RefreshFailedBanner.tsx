import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native";
import { Banner } from "react-native-paper";

import { sizes } from "@/lib/theme";

type Props = {
  /** What went wrong and what the user sees instead, already translated. */
  message: string;
  onRetry: () => void;
};

/** Non-blocking notice above a list that stays visible: reloading failed, the old data is shown (M15). */
export function RefreshFailedBanner({ message, onRetry }: Props) {
  const { t } = useTranslation();
  return (
    <Banner
      visible
      icon="cloud-off-outline"
      actions={[{ label: t("common.retry"), onPress: onRetry, contentStyle: styles.action }]}
    >
      {message}
    </Banner>
  );
}

const styles = StyleSheet.create({
  // Paper's text button is 40 dp high; the touch target must be at least touch-min.
  action: { minHeight: sizes("touch-min") },
});
