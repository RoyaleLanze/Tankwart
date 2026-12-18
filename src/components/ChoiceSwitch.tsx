import { StyleSheet, type TextStyle, View } from "react-native";
import { SegmentedButtons } from "react-native-paper";

import { findOptionValue } from "@/lib/choice";
import { useIsLargeFont } from "@/lib/fontScale";
import { SEGMENT_HIT_SLOP, sizes, spacing, useAppTheme } from "@/lib/theme";

import { WrappingButton } from "./WrappingButton";

export type ChoiceOption<T extends string> = {
  value: T;
  label: string;
};

type Props<T extends string> = {
  value: T;
  options: readonly ChoiceOption<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
  /** Names the group for TalkBack. */
  groupLabel: string;
};

/**
 * Single choice among a few options. Paper's segments cut their label to one line, so at a large
 * system font the options are stacked buttons with wrapping labels instead (issue #55).
 */
export function ChoiceSwitch<T extends string>({
  value,
  options,
  onChange,
  disabled,
  groupLabel,
}: Props<T>) {
  const large = useIsLargeFont();
  const { fonts } = useAppTheme();
  // The selected option is shown by its bolder label, not by color alone. Both weights are
  // theme fonts (label-lg is semi-bold, body-md regular), so no weight is hard-coded.
  // Deliberate deviation from M3, whose segments all use label-lg: Paper's check mark
  // (showSelectedCheck) is off because it takes width from the label, which would be cut off
  // earlier ("Registrier…"). The weight is the second cue next to the tonal fill instead, and
  // the caller cannot override it.
  const weightOf = (selected: boolean): TextStyle => ({
    fontWeight: selected ? fonts.labelLarge.fontWeight : fonts.bodyMedium.fontWeight,
  });

  if (large) {
    return (
      <View style={styles.stack} accessibilityRole="radiogroup" accessibilityLabel={groupLabel}>
        {options.map((option) => (
          <WrappingButton
            key={option.value}
            // Tonal like Paper's selected segment, so it differs from a filled submit button.
            mode={option.value === value ? "tonal" : "outlined"}
            labelStyle={weightOf(option.value === value)}
            selected={option.value === value}
            disabled={disabled}
            label={option.label}
            onPress={() => onChange(option.value)}
          />
        ))}
      </View>
    );
  }

  // Paper's SegmentedButtons passes no accessibility props on, so the group is named by a wrapper.
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={groupLabel}>
      <SegmentedButtons
        value={value}
        onValueChange={(next) => {
          // Paper reports a plain string; only our own option values count.
          const known = findOptionValue(options, next);
          if (known !== undefined) onChange(known);
        }}
        buttons={options.map((option) => ({
          value: option.value,
          label: option.label,
          showSelectedCheck: false,
          disabled,
          style: styles.segment,
          hitSlop: SEGMENT_HIT_SLOP,
          labelStyle: weightOf(option.value === value),
        }))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing("space-2") },
  // Paper's pressable (about 36 dp) is only as high as its content and sits at the top of this
  // 48 dp box. Centering keeps the label in the middle of the border (issue #358); the
  // pressable's touch area is extended to the full box by SEGMENT_HIT_SLOP.
  segment: { minHeight: sizes("touch-min"), justifyContent: "center" },
});
