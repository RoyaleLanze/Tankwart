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

// What the check mark takes from the row: the icon and the gap to the label.
const CHECK_SLOT_WIDTH = CHIP_ICON_SIZE + spacing("space-2");

type Props = {
  text: string;
  accessibilityLabel: string;
  /** Marks the chip as active (container colour and check mark): the value differs from the default. */
  highlighted: boolean;
  /**
   * Text of the default state. Where it is set, the chip keeps the width of that state while a
   * value is chosen, so the choice does not move the chips next to it. A longer chosen text
   * still widens the chip.
   */
  defaultText?: string;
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
  defaultText,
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
        <View style={styles.labelBox}>
          {defaultText ? (
            // Invisible and without height: only its width counts. The check mark takes its own
            // width from the chip, so it is taken off here and the chip stays as wide as before.
            <Text
              variant="labelLarge"
              numberOfLines={1}
              style={[styles.sizer, highlighted && styles.sizerBesideCheck]}
              importantForAccessibility="no-hide-descendants"
              accessibilityElementsHidden
            >
              {defaultText}
            </Text>
          ) : null}
          <Text variant="labelLarge" numberOfLines={CHIP_MAX_LINES} style={{ color: textColor }}>
            {text}
          </Text>
        </View>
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
  labelBox: { flexShrink: 1 },
  sizer: { height: 0, overflow: "hidden" },
  sizerBesideCheck: { marginRight: -CHECK_SLOT_WIDTH },
});
