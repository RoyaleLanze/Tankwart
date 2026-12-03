import { type StyleProp, StyleSheet, type TextStyle, View } from "react-native";
import { SegmentedButtons } from "react-native-paper";

import { findOptionValue } from "@/lib/choice";
import { LARGE_FONT_SCALE, useIsFontScaleFrom } from "@/lib/fontScale";
import { sizes, spacing, useAppTheme } from "@/lib/theme";

import { WrappingButton } from "./WrappingButton";

export type ChoiceOption<T extends string> = {
  value: T;
  label: string;
  /** Spoken instead of the label where it is read badly (e.g. the "Ø" sign); default: the label. */
  spokenLabel?: string;
};

type Props<T extends string> = {
  value: T;
  options: readonly ChoiceOption<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
  /** Names the group for TalkBack. */
  groupLabel: string;
  /** System font scale from which the options stack (default: the general large-font threshold). */
  stackFromScale?: number;
  /** Label style of the segments, for long labels in a narrow row. */
  segmentLabelStyle?: StyleProp<TextStyle>;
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
  stackFromScale = LARGE_FONT_SCALE,
  segmentLabelStyle,
}: Props<T>) {
  const large = useIsFontScaleFrom(stackFromScale);
  const { fonts } = useAppTheme();
  // The selected option is shown by its bolder label, not by color alone. Both weights are
  // theme fonts (label-lg is semi-bold, body-md regular), so no weight is hard-coded.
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
            accessibilityLabel={option.spokenLabel}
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
          accessibilityLabel: option.spokenLabel,
          showSelectedCheck: false,
          disabled,
          style: styles.segment,
          labelStyle: [segmentLabelStyle, weightOf(option.value === value)],
        }))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing("space-2") },
  segment: { minHeight: sizes("touch-min") },
});
