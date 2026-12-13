import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Appbar, Text } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ICON_BUTTON_TOUCH, sizes, spacing, useAppTheme } from "@/lib/theme";

export type AppBarAction = {
  /** Material Community icon name. */
  icon: string;
  /** Icon-only button: TalkBack reads this. */
  label: string;
  onPress: () => void;
  /** E.g. while the action runs; TalkBack then reads the button as unavailable. */
  disabled?: boolean;
};

type Props = {
  /** Sub-pages: the one title of the screen. */
  title?: string;
  /** Main screens: shown at the start instead of a title, e.g. the vehicle switcher. */
  start?: ReactNode;
  /** Shows a back arrow (sub-pages). */
  onBack?: () => void;
  /** Shows the settings gear (main screens). */
  onSettings?: () => void;
  /** Icon buttons at the end of a sub-page, e.g. edit and delete of a detail screen. */
  actions?: readonly AppBarAction[];
};

/**
 * Top app bar with exactly one title or the vehicle switcher (design-system.md → TopAppBar).
 * Paper's Appbar.Header has a fixed height and a one-line title, which cut long titles and their
 * descenders at a large system font (issue #55). This bar is top-app-bar high at least, grows
 * with a wrapping title and otherwise looks the same.
 */
export function AppBar({ title, start, onBack, onSettings, actions = [] }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        backgroundColor: colors.surface,
        // On the outer view: minHeight of the row would else include the inset.
        paddingTop: insets.top,
        paddingLeft: insets.left + BAR_PADDING,
        paddingRight: insets.right + BAR_PADDING,
      }}
    >
      <View style={styles.row}>
        {onBack && (
          <Appbar.BackAction
            onPress={onBack}
            iconColor={colors.onSurface}
            accessibilityLabel={t("common.back")}
            style={ICON_BUTTON_TOUCH}
          />
        )}
        {start ? (
          <View style={styles.start}>{start}</View>
        ) : title ? (
          <Text
            variant="titleLarge"
            accessibilityRole="header"
            // A word wider than the line breaks with a hyphen, not in the middle (issue #55).
            android_hyphenationFrequency="normal"
            style={[styles.title, { color: colors.onSurface }]}
          >
            {title}
          </Text>
        ) : (
          // No title: the spacer keeps the actions and the gear at the end.
          <View style={styles.spacer} />
        )}
        {actions.map((action) => (
          <Appbar.Action
            key={action.label}
            icon={action.icon}
            iconColor={colors.onSurface}
            onPress={action.onPress}
            disabled={action.disabled}
            accessibilityLabel={action.label}
            style={ICON_BUTTON_TOUCH}
          />
        ))}
        {onSettings && (
          <Appbar.Action
            icon="cog-outline"
            onPress={onSettings}
            accessibilityLabel={t("common.settings")}
            style={ICON_BUTTON_TOUCH}
          />
        )}
      </View>
    </View>
  );
}

// The same side padding as Paper's Appbar.
const BAR_PADDING = spacing("space-1");

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", minHeight: sizes("top-app-bar") },
  // Wraps instead of being cut off; the padding keeps the lines off the bar edge.
  title: { flex: 1, paddingHorizontal: spacing("space-3"), paddingVertical: spacing("space-2") },
  spacer: { flex: 1 },
  // Takes the free width like the title, so the gear stays at the end.
  start: {
    flex: 1,
    alignItems: "flex-start",
    paddingHorizontal: spacing("space-2"),
  },
});
