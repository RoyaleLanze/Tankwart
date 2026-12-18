import { StyleSheet, View } from "react-native";
import { Icon, Text, TouchableRipple } from "react-native-paper";

import {
  CHIP_BORDER_WIDTH,
  CHIP_HEIGHT,
  CHIP_ICON_SIZE,
  radius,
  sizes,
  spacing,
  useAppTheme,
} from "@/lib/theme";

// A long label wraps to this many lines before it is cut off.
export const CHIP_MAX_LINES = 2;

type Props = {
  text: string;
  accessibilityLabel: string;
  /** Marks the chip as active (container colour and check mark): the value differs from the default. */
  highlighted: boolean;
  /** Whether its menu is open; TalkBack announces the chip as expandable. */
  expanded: boolean;
  onPress: () => void;
};

/**
 * The chip of a FilterMenuChip. Paper's Chip fixes its label to one line, so a long station name
 * was cut at "Autohof Karl…esstraße" even where a second line would have fit it (issue #475). This
 * one looks like Paper's outlined chip but wraps up to two lines. The dropdown arrow sits beside
 * the text, not inside it: the ellipsis of a multi-line text cuts the end (Android has no
 * "middle" there), and the arrow must stay visible. Like VehicleChip, the touchable is touch-min
 * high and the 32 dp chip surface sits inside it.
 */
export function FilterChipButton({
  text,
  accessibilityLabel,
  highlighted,
  expanded,
  onPress,
}: Props) {
  const { colors } = useAppTheme();
  const textColor = highlighted ? colors.onSecondaryContainer : colors.onSurfaceVariant;
  const background = highlighted ? colors.secondaryContainer : colors.background;
  return (
    <TouchableRipple
      onPress={onPress}
      borderless
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: highlighted, expanded }}
      style={styles.touch}
    >
      <View style={[styles.chip, { backgroundColor: background, borderColor: colors.outline }]}>
        {highlighted ? <Icon source="check" size={CHIP_ICON_SIZE} color={textColor} /> : null}
        <Text
          variant="labelLarge"
          numberOfLines={CHIP_MAX_LINES}
          style={[styles.label, { color: textColor }]}
        >
          {text}
        </Text>
        <Icon source="menu-down" size={CHIP_ICON_SIZE} color={textColor} />
      </View>
    </TouchableRipple>
  );
}

const styles = StyleSheet.create({
  // maxWidth: a long label wraps inside the row instead of widening the chip past the screen.
  touch: {
    maxWidth: "100%",
    minHeight: sizes("touch-min"),
    justifyContent: "center",
    borderRadius: radius("radius-sm"),
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing("space-2"),
    // Paper's 32 dp are the content, its border comes on top.
    minHeight: CHIP_HEIGHT + 2 * CHIP_BORDER_WIDTH,
    paddingHorizontal: spacing("space-3"),
    paddingVertical: spacing("space-1"),
    borderWidth: CHIP_BORDER_WIDTH,
    borderRadius: radius("radius-sm"),
  },
  label: { flexShrink: 1 },
});
