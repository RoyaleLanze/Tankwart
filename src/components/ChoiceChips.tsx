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
};

/** A row of filter chips for exactly one choice. It wraps instead of being cut off. */
export function ChoiceChips<T extends string | number>({
  label,
  options,
  value,
  onChange,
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
          onPress={() => onChange(option.value)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing("space-2") },
});
