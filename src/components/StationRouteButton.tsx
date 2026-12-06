import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native";
import { Portal, Snackbar } from "react-native-paper";

import { WrappingButton } from "@/components/WrappingButton";
import { sizes, spacing } from "@/lib/theme";

type Props = {
  stationName: string;
  onPress: () => void;
  /** No map app could open the route: tells the user so. */
  failed: boolean;
  onDismissFailure: () => void;
};

/** "Route planen": opens the map app with the station as destination (#102). */
export function StationRouteButton({ stationName, onPress, failed, onDismissFailure }: Props) {
  const { t } = useTranslation();
  return (
    <>
      <WrappingButton
        mode="outlined"
        icon="directions"
        label={t("stationDetail.route")}
        accessibilityLabel={t("stationDetail.routeSpoken", { name: stationName })}
        onPress={onPress}
      />
      <Portal>
        <Snackbar visible={failed} onDismiss={onDismissFailure} wrapperStyle={styles.snackbar}>
          {t("stationDetail.routeFailed")}
        </Snackbar>
      </Portal>
    </>
  );
}

// Above the fixed "Hier tanken" button at the bottom, so the message does not cover it.
const styles = StyleSheet.create({
  snackbar: { bottom: sizes("touch-min") + 2 * spacing("space-4") },
});
