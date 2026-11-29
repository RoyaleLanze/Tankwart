import { Chip } from "react-native-paper";

import { CHIP_HIT_SLOP, useAppTheme } from "@/lib/theme";

type Props = {
  label: string;
  /** Name of the group, read before the label ("Umkreis: 5 km"); TalkBack has no group context on a chip. */
  groupLabel?: string;
  selected: boolean;
  onPress: () => void;
};

/**
 * One filter chip of a single-choice group (design-system.md → Chip). The selected chip shows a
 * check mark, not only a color. TalkBack reads "Optionsfeld" and the selected state.
 */
export function ChoiceChip({ label, groupLabel, selected, onPress }: Props) {
  const { colors } = useAppTheme();

  return (
    <Chip
      mode="outlined"
      selected={selected}
      showSelectedCheck
      // M3 filter chips: unselected ones are unfilled, the selected one is filled.
      // Paper fills both with surface, so the colors are set here.
      style={{ backgroundColor: selected ? colors.secondaryContainer : colors.background }}
      selectedColor={selected ? colors.onSecondaryContainer : undefined}
      onPress={onPress}
      hitSlop={CHIP_HIT_SLOP}
      accessibilityRole="radio"
      accessibilityLabel={groupLabel ? `${groupLabel}: ${label}` : undefined}
    >
      {label}
    </Chip>
  );
}
