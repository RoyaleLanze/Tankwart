import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useState } from "react";
import { Chip, Menu } from "react-native-paper";

import { MenuRow } from "@/components/MenuRow";
import { CHIP_HIT_SLOP, useAppTheme } from "@/lib/theme";

// Paper draws chip icons at 18 dp; the dropdown arrow matches them.
const CHIP_ICON_SIZE = 18;

type Option<T> = { value: T; label: string };

type Props<T> = {
  /** Names the filter ("Kraftstoff"); TalkBack reads it before the chosen value. */
  groupLabel: string;
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
};

/**
 * A filter chip that shows the chosen value and opens a menu of all values on tap. Replaces a
 * row of ChoiceChips where space is short (stations header). The chosen entry has a check mark.
 */
export function FilterMenuChip<T extends string | number>({
  groupLabel,
  options,
  value,
  onChange,
}: Props<T>) {
  const { colors } = useAppTheme();
  const [isOpen, setIsOpen] = useState(false);
  const selectedLabel = options.find((option) => option.value === value)?.label ?? "";

  function select(next: T) {
    setIsOpen(false);
    onChange(next);
  }

  return (
    <Menu
      visible={isOpen}
      onDismiss={() => setIsOpen(false)}
      anchorPosition="bottom"
      // Edge-to-edge: the measured anchor position already contains the status bar (see VehicleSwitcher).
      statusBarHeight={0}
      anchor={
        <Chip
          mode="outlined"
          style={{ backgroundColor: colors.background }}
          onPress={() => setIsOpen(true)}
          // Paper's Menu wraps the anchor in a 32 dp view, but the slop still works on Android
          // (checked on a device: taps 6 dp above and below the chip open the menu).
          hitSlop={CHIP_HIT_SLOP}
          accessibilityRole="button"
          accessibilityLabel={`${groupLabel}: ${selectedLabel}`}
        >
          {/* The icon font renders inside the label text, so the arrow follows the last word. */}
          {`${selectedLabel} `}
          <MaterialCommunityIcons
            name="menu-down"
            size={CHIP_ICON_SIZE}
            color={colors.onSurfaceVariant}
          />
        </Chip>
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
    </Menu>
  );
}
