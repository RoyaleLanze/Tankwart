import { type StyleProp, StyleSheet, type TextStyle, View } from "react-native";
import { SegmentedButtons } from "react-native-paper";

import { useIsLargeFont } from "@/lib/fontScale";
import { sizes, spacing } from "@/lib/theme";

import { WrappingButton } from "./WrappingButton";

export type ChoiceOption<T extends string> = { value: T; label: string };

type Props<T extends string> = {
  value: T;
  options: readonly ChoiceOption<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
  /** Names the group for TalkBack. */
  groupLabel?: string;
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
  segmentLabelStyle,
}: Props<T>) {
  const large = useIsLargeFont();

  if (large) {
    return (
      <View style={styles.stack} accessibilityRole="radiogroup" accessibilityLabel={groupLabel}>
        {options.map((option) => (
          <WrappingButton
            key={option.value}
            // Tonal like Paper's selected segment, so it differs from a filled submit button.
            mode={option.value === value ? "tonal" : "outlined"}
            // The check mark shows the selected option without relying on color alone.
            icon={option.value === value ? "check" : undefined}
            selected={option.value === value}
            disabled={disabled}
            label={option.label}
            onPress={() => onChange(option.value)}
          />
        ))}
      </View>
    );
  }

  return (
    <SegmentedButtons
      value={value}
      onValueChange={(next) => {
        // Paper reports a plain string; only our own option values count.
        const option = options.find((candidate) => candidate.value === next);
        if (option) onChange(option.value);
      }}
      buttons={options.map((option) => ({
        value: option.value,
        label: option.label,
        showSelectedCheck: true,
        disabled,
        style: styles.segment,
        labelStyle: segmentLabelStyle,
      }))}
      aria-label={groupLabel}
    />
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing("space-2") },
  segment: { minHeight: sizes("touch-min") },
});
