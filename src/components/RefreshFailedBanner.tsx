import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native";
import { Banner } from "react-native-paper";

import { sizes } from "@/lib/theme";

type Props = {
  onRetry: () => void;
};

/** Non-blocking notice above a list that stays visible: reloading failed, the old data is shown (M15). */
export function RefreshFailedBanner({ onRetry }: Props) {
  const { t } = useTranslation();
  return (
    <Banner
      visible
      icon="cloud-off-outline"
      actions={[{ label: t("common.retry"), onPress: onRetry, contentStyle: styles.action }]}
    >
      {t("history.refreshFailed")}
    </Banner>
  );
}

const styles = StyleSheet.create({
  // Paper's text button is 40 dp high; the touch target must be at least touch-min.
  action: { minHeight: sizes("touch-min") },
});
