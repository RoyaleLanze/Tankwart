import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Appbar } from "react-native-paper";

import { radius, sizes, spacing } from "@/lib/theme";

type Props = {
  /** Sub-pages: the one title of the screen. */
  title?: string;
  /** Main screens: shown at the start instead of a title, e.g. the vehicle switcher. */
  start?: ReactNode;
  /** Shows a back arrow (sub-pages). */
  onBack?: () => void;
  /** Shows the settings gear (main screens). */
  onSettings?: () => void;
};

/** Top app bar with exactly one title or the vehicle switcher (design-system.md → TopAppBar). */
export function AppBar({ title, start, onBack, onSettings }: Props) {
  const { t } = useTranslation();
  return (
    <Appbar.Header>
      {onBack && (
        <Appbar.BackAction
          onPress={onBack}
          accessibilityLabel={t("common.back")}
          style={styles.iconButton}
        />
      )}
      {start ? <View style={styles.start}>{start}</View> : <Appbar.Content title={title ?? ""} />}
      {onSettings && (
        <Appbar.Action
          icon="cog-outline"
          onPress={onSettings}
          accessibilityLabel={t("common.settings")}
          style={styles.iconButton}
        />
      )}
    </Appbar.Header>
  );
}

const styles = StyleSheet.create({
  // Paper's icon button is 40 dp and its hitSlop does not work on Android (overflow hidden),
  // so the button itself gets touch-min, like the menu button in VehicleCard. Paper's IconButton
  // has margin 6, which is dropped so the 48 dp button sits at the bar padding (M3).
  iconButton: {
    marginHorizontal: 0,
    width: sizes("touch-min"),
    height: sizes("touch-min"),
    borderRadius: radius("radius-full"),
  },
  // Takes the free width like Appbar.Content, so the gear stays at the end.
  start: {
    flex: 1,
    alignItems: "flex-start",
    paddingHorizontal: spacing("space-2"),
  },
});
