import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native";
import { Portal, Snackbar } from "react-native-paper";

import { WrappingButton } from "@/components/WrappingButton";
import { ABOVE_FIXED_BUTTON_OFFSET, sizes } from "@/lib/theme";

type Props = {
  stationName: string;
  onPress: () => void;
  /** No map app could open the route: tells the user so. */
  failed: boolean;
  onDismissFailure: () => void;
};

/** "In Karten öffnen": opens the map app with the station as destination (#102). */
export function StationRouteButton({ stationName, onPress, failed, onDismissFailure }: Props) {
  const { t } = useTranslation();
  return (
    <>
      <WrappingButton
        mode="outlined"
        icon="map-marker"
        label={t("stationDetail.route")}
        accessibilityLabel={t("stationDetail.routeSpoken", { name: stationName })}
        accessibilityHint={t("stationDetail.routeHint")}
        onPress={onPress}
      />
      <Portal>
        <Snackbar
          visible={failed}
          onDismiss={onDismissFailure}
          action={{
            label: t("stationDetail.routeDismiss"),
            onPress: onDismissFailure,
            style: styles.action,
            contentStyle: styles.action,
          }}
          wrapperStyle={styles.snackbar}
        >
          {t("stationDetail.routeFailed")}
        </Snackbar>
      </Portal>
    </>
  );
}

const styles = StyleSheet.create({
  // Paper's text button is 40 dp high; the touch target must be at least touch-min.
  action: { minHeight: sizes("touch-min") },
  snackbar: { bottom: ABOVE_FIXED_BUTTON_OFFSET },
});
