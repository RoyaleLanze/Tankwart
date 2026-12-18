import { StyleSheet, View } from "react-native";
import { Icon, Text, TouchableRipple } from "react-native-paper";

import { CHIP_HIT_SLOP, PAPER_CHIP_HEIGHT, radius, spacing, useAppTheme } from "@/lib/theme";

// Paper draws chip icons at 18 dp; the check mark and the dropdown arrow match them.
const CHIP_ICON_SIZE = 18;
// A long label wraps to this many lines before it is cut off.
const CHIP_MAX_LINES = 2;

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
 * "middle" there), and the arrow must stay visible.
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
      hitSlop={CHIP_HIT_SLOP}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: highlighted, expanded }}
      style={[styles.chip, { backgroundColor: background, borderColor: colors.outline }]}
    >
      <View style={styles.content}>
        {highlighted ? <Icon source="check" size={CHIP_ICON_SIZE} color={textColor} /> : null}
        <Text
          variant="labelLarge"
          numberOfLines={CHIP_MAX_LINES}
          style={[styles.label, { color: textColor }]}
        >
          {text}
        </Text>
        <Icon source="menu-down" size={CHIP_ICON_SIZE} color={colors.onSurfaceVariant} />
      </View>
    </TouchableRipple>
  );
}

const styles = StyleSheet.create({
  // maxWidth: a long label wraps inside the row instead of widening the chip past the screen.
  chip: {
    maxWidth: "100%",
    borderWidth: 1,
    borderRadius: radius("radius-sm"),
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing("space-2"),
    minHeight: PAPER_CHIP_HEIGHT,
    paddingHorizontal: spacing("space-3"),
    paddingVertical: spacing("space-1"),
  },
  label: { flexShrink: 1 },
});
