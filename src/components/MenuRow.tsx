import type { ComponentProps } from "react";
import { StyleSheet, View } from "react-native";
import { Icon, Text, TouchableRipple } from "react-native-paper";

import { ICON_SIZE, sizes, spacing, useAppTheme } from "@/lib/theme";

type IconSource = ComponentProps<typeof Icon>["source"];

type Props = {
  title: string;
  icon?: IconSource;
  /** At the end of the row, e.g. the check mark of the selected entry. */
  trailingIcon?: IconSource;
  /** Replaces the default icon color, e.g. red for a destructive entry. */
  iconColor?: string;
  onPress: () => void;
  accessibilityState?: { selected?: boolean };
};

// Paper's Menu.Item bounds (MIN_WIDTH/MAX_WIDTH in react-native-paper/src/components/Menu/utils.ts),
// so the menu keeps its width.
const MENU_MIN_WIDTH = 112;
const MENU_MAX_WIDTH = 280;
// Short titles keep the menu as wide as Paper's: the title area is at least this wide.
const MIN_TITLE_WIDTH = MENU_MIN_WIDTH - spacing("space-3");

/**
 * Entry of a Menu. Paper's Menu.Item has a fixed height of 48 dp and a one-line title, so at a
 * large system font the title is cut off and the icons stick to the top (issue #55). This row
 * grows with the text and centers the icons. At normal size it looks the same.
 */
export function MenuRow({
  title,
  icon,
  trailingIcon,
  iconColor,
  onPress,
  accessibilityState,
}: Props) {
  const { colors } = useAppTheme();
  const color = iconColor ?? colors.onSurfaceVariant;

  return (
    <TouchableRipple
      onPress={onPress}
      accessibilityRole="menuitem"
      accessibilityState={accessibilityState}
      style={styles.row}
    >
      <View style={[styles.content, !icon && styles.contentWithoutIcon]}>
        {icon ? <Icon source={icon} size={ICON_SIZE} color={color} /> : null}
        <Text variant="bodyLarge" style={[styles.title, { color: colors.onSurface }]}>
          {title}
        </Text>
        {trailingIcon ? (
          <View style={styles.trailingIcon}>
            <Icon source={trailingIcon} size={ICON_SIZE} color={color} />
          </View>
        ) : null}
      </View>
    </TouchableRipple>
  );
}

const styles = StyleSheet.create({
  row: { minWidth: MENU_MIN_WIDTH, maxWidth: MENU_MAX_WIDTH },
  content: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing("space-3"),
    minHeight: sizes("touch-min"),
    paddingVertical: spacing("space-2"),
    paddingHorizontal: spacing("space-3"),
  },
  // Without an icon the title starts at the same inset as in Paper's menu.
  contentWithoutIcon: { paddingLeft: spacing("space-4") },
  // The title wraps when the menu is at its maximum width; the check mark stays at the end.
  title: { flexShrink: 1, minWidth: MIN_TITLE_WIDTH },
  trailingIcon: { marginLeft: "auto" },
});
