import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { StyleSheet, View } from "react-native";
import { Icon, Text, TouchableRipple } from "react-native-paper";

import { CHIP_HIT_SLOP, radius, sizes, spacing, useAppTheme } from "@/lib/theme";

type Props = {
  name: string;
  accessibilityLabel: string;
  onPress: () => void;
};

// Paper draws chip icons at 18 dp; the dropdown arrow matches the car icon and the label color.
const CHIP_ICON_SIZE = 18;
// Paper's M3 chips are 32 dp high.
const CHIP_MIN_HEIGHT = sizes("touch-min") - 2 * CHIP_HIT_SLOP.top;

/**
 * Chip with the name of the active vehicle. Paper's Chip fixes its label to one line, so a long
 * name was cut off at a large system font (issue #55). This one wraps and looks like Paper's
 * flat chip with a leading icon.
 */
export function VehicleChip({ name, accessibilityLabel, onPress }: Props) {
  const { colors } = useAppTheme();
  return (
    <TouchableRipple
      onPress={onPress}
      hitSlop={CHIP_HIT_SLOP}
      borderless
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[styles.chip, { backgroundColor: colors.secondaryContainer }]}
    >
      <View style={styles.content}>
        <Icon source="car" size={CHIP_ICON_SIZE} color={colors.primary} />
        {/* The icon font renders inside the label text, so the arrow follows the last word.
            TalkBack reads the label above instead. */}
        <Text variant="labelLarge" style={[styles.label, { color: colors.onSecondaryContainer }]}>
          {`${name} `}
          <MaterialCommunityIcons
            name="menu-down"
            size={CHIP_ICON_SIZE}
            color={colors.onSecondaryContainer}
          />
        </Text>
      </View>
    </TouchableRipple>
  );
}

const styles = StyleSheet.create({
  // maxWidth: the chip stays clear of the gear; a long name wraps instead of widening it.
  chip: { maxWidth: "100%", borderRadius: radius("radius-sm") },
  content: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing("space-2"),
    minHeight: CHIP_MIN_HEIGHT,
    paddingLeft: spacing("space-2"),
    paddingRight: spacing("space-4"),
    paddingVertical: spacing("space-1"),
  },
  label: { flexShrink: 1 },
});
