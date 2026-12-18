import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { type ReactNode, useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Chip, Menu } from "react-native-paper";

import { MenuRow } from "@/components/MenuRow";
import { CHIP_HIT_SLOP, useAppTheme } from "@/lib/theme";
import { useCloseOnBack } from "@/lib/useCloseOnBack";

// Paper draws chip icons at 18 dp; the dropdown arrow matches them.
const CHIP_ICON_SIZE = 18;

type Option<T> = { value: T; label: string };

type Props<T> = {
  /** Names the filter ("Kraftstoff"); TalkBack reads it before the chosen value. */
  groupLabel: string;
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Replaces the chip text ("Tankmenge 80 %") and its spoken label where the value alone is unclear. */
  chip?: { text: string; spokenLabel: string };
  /** Marks the chip as active (container colour and check mark): the value differs from the default. */
  highlighted?: boolean;
  /** Extra rows below the options, e.g. a switch. The menu stays open while they are used. */
  footer?: ReactNode;
};

/**
 * A filter chip that shows the chosen value and opens a menu of all values on tap. Replaces a
 * row of ChoiceChips where space is short (stations header). The chosen entry has a check mark.
 * A `footer` adds rows below the options (the tank share chip carries the switch "Umweg").
 */
export function FilterMenuChip<T extends string | number>({
  groupLabel,
  options,
  value,
  onChange,
  chip,
  highlighted = false,
  footer,
}: Props<T>) {
  const { colors } = useAppTheme();
  const [isOpen, setIsOpen] = useState(false);
  const close = useCallback(() => setIsOpen(false), []);
  useCloseOnBack(isOpen, close);
  const selectedLabel = options.find((option) => option.value === value)?.label ?? "";

  function select(next: T) {
    setIsOpen(false);
    onChange(next);
  }

  return (
    <Menu
      visible={isOpen}
      onDismiss={close}
      anchorPosition="bottom"
      // Edge-to-edge: the measured anchor position already contains the status bar (see VehicleSwitcher).
      statusBarHeight={0}
      anchor={
        // Paper's Menu wraps the anchor in a view without a width limit, so a long label would
        // push the chip off the screen. The wrapper keeps it within the row (checked at font 2.0).
        <View style={styles.anchor}>
          <Chip
            mode="outlined"
            // Highlighted: Paper adds the check mark; its selected colour barely differs from the screen.
            style={highlighted ? undefined : { backgroundColor: colors.background }}
            // Cuts the middle, so the dropdown arrow at the end of the label stays visible.
            ellipsizeMode="middle"
            selected={highlighted}
            onPress={() => setIsOpen(true)}
            // Paper's Menu wraps the anchor in a 32 dp view, but the slop still works on Android
            // (checked on a device: taps 6 dp above and below the chip open the menu).
            hitSlop={CHIP_HIT_SLOP}
            accessibilityRole="button"
            accessibilityLabel={chip?.spokenLabel ?? `${groupLabel}: ${selectedLabel}`}
          >
            {/* The icon font renders inside the label text, so the arrow follows the last word. */}
            {`${chip?.text ?? selectedLabel} `}
            <MaterialCommunityIcons
              name="menu-down"
              size={CHIP_ICON_SIZE}
              color={colors.onSurfaceVariant}
            />
          </Chip>
        </View>
      }
    >
      {options.map((option) => {
        const isSelected = option.value === value;
        return (
          <MenuRow
            key={option.value}
            title={option.label}
            // At the end, so the entries stay aligned whether they have a check mark or not.
            trailingIcon={isSelected ? "check" : undefined}
            onPress={() => select(option.value)}
            accessibilityState={{ selected: isSelected }}
          />
        );
      })}
      {footer}
    </Menu>
  );
}

const styles = StyleSheet.create({
  anchor: { maxWidth: "100%" },
});
