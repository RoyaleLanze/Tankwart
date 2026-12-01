import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { StyleSheet, View } from "react-native";
import { Icon, Text, TouchableRipple } from "react-native-paper";

import { radius, sizes, spacing, useAppTheme } from "@/lib/theme";

type Props = {
  name: string;
  accessibilityLabel: string;
  onPress: () => void;
  /** Whether the vehicle menu is open; TalkBack announces the chip as expandable. */
  expanded: boolean;
};

// Paper draws chip icons at 18 dp; the dropdown arrow matches the car icon and the label color.
const CHIP_ICON_SIZE = 18;
// Paper's M3 chips are 32 dp high; the touchable around them is touch-min high.
const CHIP_MIN_HEIGHT = 32;

/**
 * Chip with the name of the active vehicle. Paper's Chip fixes its label to one line, so a long
 * name was cut off at a large system font (issue #55). This one wraps and looks like Paper's
 * flat chip with a leading icon.
 */
export function VehicleChip({ name, accessibilityLabel, onPress, expanded }: Props) {
  const { colors } = useAppTheme();
  return (
    <TouchableRipple
      onPress={onPress}
      borderless
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ expanded }}
      style={styles.touch}
    >
      <View style={[styles.content, { backgroundColor: colors.secondaryContainer }]}>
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
  // The touch target is the full 48 dp, inside it sits the 32 dp chip surface.
  touch: {
    maxWidth: "100%",
    minHeight: sizes("touch-min"),
    justifyContent: "center",
    borderRadius: radius("radius-sm"),
  },
  content: {
    borderRadius: radius("radius-sm"),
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
