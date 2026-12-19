import { type ReactNode, useCallback, useState } from "react";
import { Menu } from "react-native-paper";

import { FilterChipButton } from "@/components/FilterChipButton";
import { MenuRow } from "@/components/MenuRow";
import { useCloseOnBack } from "@/lib/useCloseOnBack";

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
  /** Text of the default value; the chip keeps its width while another value is chosen. */
  defaultText?: string;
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
  defaultText,
  footer,
}: Props<T>) {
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
        <FilterChipButton
          text={chip?.text ?? selectedLabel}
          accessibilityLabel={chip?.spokenLabel ?? `${groupLabel}: ${selectedLabel}`}
          highlighted={highlighted}
          defaultText={defaultText}
          expanded={isOpen}
          onPress={() => setIsOpen(true)}
        />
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
