import { StyleSheet } from "react-native";
import { Chip } from "react-native-paper";

import { CHIP_HIT_SLOP, useAppTheme } from "@/lib/theme";

// The three constants below mirror Paper's chip layout (react-native-paper 5.15.5). After a Paper
// update, check at font scale 1.3 on the emulator that a chip keeps its width when selected.
// Paper's label margin on each side of a chip without a check mark (M3: 8 * 2).
const PAPER_CHIP_LABEL_MARGIN = 16;
// What the check mark adds to a selected chip: its 18 dp icon plus 8 dp padding, minus the 8 dp
// Paper takes off the label margin next to an icon.
const CHECK_MARK_EXTRA_WIDTH = 18;
// With `reserveCheckSpace`, unselected chips keep that width free, half on each side, so a chip
// does not get wider when it is selected and the row does not wrap differently (large font sizes).
const UNSELECTED_LABEL_MARGIN = PAPER_CHIP_LABEL_MARGIN + CHECK_MARK_EXTRA_WIDTH / 2;

type Props = {
  label: string;
  /** Spoken instead of the label where it is read badly (e.g. the "Ø" sign); default: the label. */
  spokenLabel?: string;
  /** Name of the group, read before the label ("Umkreis: 5 km"); TalkBack has no group context on a chip. */
  groupLabel?: string;
  selected: boolean;
  /**
   * Keeps the chip's width when it is selected, so the row neither shifts nor wraps differently.
   * Makes unselected chips wider, so it is not the default: a row like RadiusChips (four short
   * chips) would wrap at the default font size. Used for forms, where a re-wrapping row would
   * shift the fields below, and for the metric switch, which wraps anyway.
   */
  reserveCheckSpace?: boolean;
  onPress: () => void;
};

/**
 * One filter chip of a single-choice group (design-system.md → Chip). The selected chip shows a
 * check mark, not only a color. TalkBack reads "Optionsfeld" and the selected state.
 */
export function ChoiceChip({
  label,
  spokenLabel,
  groupLabel,
  selected,
  reserveCheckSpace = false,
  onPress,
}: Props) {
  const { colors } = useAppTheme();
  const accessibilityLabel = groupLabel ? `${groupLabel}: ${spokenLabel ?? label}` : spokenLabel;

  return (
    <Chip
      mode="outlined"
      selected={selected}
      showSelectedCheck
      // M3 filter chips: unselected ones are unfilled, the selected one is filled.
      // Paper fills both with surface, so the colors are set here.
      style={{ backgroundColor: selected ? colors.secondaryContainer : colors.background }}
      selectedColor={selected ? colors.onSecondaryContainer : undefined}
      textStyle={reserveCheckSpace && !selected ? styles.reservedCheckSpace : undefined}
      onPress={onPress}
      hitSlop={CHIP_HIT_SLOP}
      accessibilityRole="radio"
      accessibilityLabel={accessibilityLabel}
    >
      {label}
    </Chip>
  );
}

const styles = StyleSheet.create({
  // marginLeft and marginRight, because Paper sets those and they win over marginHorizontal.
  reservedCheckSpace: { marginLeft: UNSELECTED_LABEL_MARGIN, marginRight: UNSELECTED_LABEL_MARGIN },
});
