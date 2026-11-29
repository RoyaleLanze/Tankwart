import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Icon, Text } from "react-native-paper";

import { radius, spacing, typeStyle, useAppTheme } from "@/lib/theme";

const BADGE_ICON_SIZE = 16;

type Props = {
  isOpen: boolean;
};

/** "Geöffnet" / "Geschlossen": the state is carried by icon and text, the color only supports it. */
export function OpenBadge({ isOpen }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  // Closed is a neutral badge in the design system, not a warning (design-system.md → Badge).
  // onSurface, not onSurfaceVariant: on surfaceVariant the latter reaches only 4.0–4.3:1.
  const background = isOpen ? colors.successContainer : colors.surfaceVariant;
  const foreground = isOpen ? colors.onSuccessContainer : colors.onSurface;

  return (
    <View style={[styles.badge, { backgroundColor: background }]}>
      <Icon
        source={isOpen ? "check-circle-outline" : "close-circle-outline"}
        size={BADGE_ICON_SIZE}
        color={foreground}
      />
      <Text style={[typeStyle("label-sm"), { color: foreground }]}>
        {isOpen ? t("stationCard.open") : t("stationCard.closed")}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: spacing("space-1"),
    paddingVertical: spacing("space-1"),
    paddingHorizontal: spacing("space-2"),
    borderRadius: radius("radius-full"),
  },
});
