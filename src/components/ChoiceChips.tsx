import { StyleSheet, View } from "react-native";

import { ChoiceChip } from "@/components/ChoiceChip";
import { spacing } from "@/lib/theme";

type Option<T> = {
  value: T;
  label: string;
  /** Spoken instead of the label where it is read badly (e.g. the "Ø" sign). */
  spokenLabel?: string;
};

type Props<T> = {
  /** Names the group for the screen reader; the chip labels alone say what is chosen. */
  label: string;
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
  /** See ChoiceChip: for rows that must not shift when the selection moves. */
  reserveCheckSpace?: boolean;
};

/** A row of filter chips for exactly one choice. It wraps instead of being cut off. */
export function ChoiceChips<T extends string | number>({
  label,
  options,
  value,
  onChange,
  reserveCheckSpace = false,
}: Props<T>) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.chips}>
      {options.map((option) => (
        <ChoiceChip
          key={option.value}
          label={option.label}
          spokenLabel={option.spokenLabel}
          groupLabel={label}
          selected={option.value === value}
          reserveCheckSpace={reserveCheckSpace}
          onPress={() => onChange(option.value)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: spacing("space-2"),
    // Twice the gap: the 8 dp hit slop of a chip must not reach into the row above or below.
    rowGap: spacing("space-4"),
  },
});
