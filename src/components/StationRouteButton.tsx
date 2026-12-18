import { useTranslation } from "react-i18next";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { Portal, Snackbar } from "react-native-paper";

import { WrappingButton } from "@/components/WrappingButton";
import { sizes } from "@/lib/theme";

type Props = {
  stationName: string;
  onPress: () => void;
  /** No map app could open the route: tells the user so. */
  failed: boolean;
  onDismissFailure: () => void;
  /** Height of the fixed footer holding this button, so the message sits above it. */
  snackbarOffset: number;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
};

/** "Route": opens the map app with the station as destination (#102). */
export function StationRouteButton({
  stationName,
  onPress,
  failed,
  onDismissFailure,
  snackbarOffset,
  style,
  contentStyle,
}: Props) {
  const { t } = useTranslation();
  return (
    <>
      <WrappingButton
        mode="tonal"
        icon="directions"
        label={t("stationDetail.route")}
        accessibilityLabel={t("stationDetail.routeSpoken", { name: stationName })}
        accessibilityHint={t("stationDetail.routeHint")}
        onPress={onPress}
        style={style}
        contentStyle={contentStyle}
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
          wrapperStyle={{ bottom: snackbarOffset }}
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
});
