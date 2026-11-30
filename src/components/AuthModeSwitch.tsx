import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { SegmentedButtons } from "react-native-paper";

import type { AuthMode } from "@/features/auth/types";
import { useIsLargeFont } from "@/lib/fontScale";
import { sizes, spacing } from "@/lib/theme";

import { WrappingButton } from "./WrappingButton";

export const MODE_LABEL_KEYS = { signIn: "auth.signIn", signUp: "auth.signUp" } as const;
const MODES: AuthMode[] = ["signIn", "signUp"];

// Paper's segments are 38 dp tappable (9 + 20 + 9); the label padding brings them to touch-min.
const PAPER_SEGMENT_TAPPABLE_HEIGHT = 38;
const SEGMENT_LABEL_PADDING = (sizes("touch-min") - PAPER_SEGMENT_TAPPABLE_HEIGHT) / 2;

type Props = { mode: AuthMode; onChange: (mode: AuthMode) => void; disabled: boolean };

/**
 * Sign in / register tabs. Paper's segments cut their label to one line, so at a large system
 * font the two modes are stacked buttons with wrapping labels instead (issue #55).
 */
export function AuthModeSwitch({ mode, onChange, disabled }: Props) {
  const { t } = useTranslation();
  const large = useIsLargeFont();

  if (large) {
    return (
      <View style={styles.stack}>
        {MODES.map((value) => (
          <WrappingButton
            key={value}
            // Tonal like Paper's selected segment, so it differs from the filled submit button.
            mode={value === mode ? "tonal" : "outlined"}
            // The check mark shows the selected mode without relying on color alone.
            icon={value === mode ? "check" : undefined}
            selected={value === mode}
            disabled={disabled}
            label={t(MODE_LABEL_KEYS[value])}
            onPress={() => onChange(value)}
          />
        ))}
      </View>
    );
  }

  return (
    <SegmentedButtons
      value={mode}
      onValueChange={onChange}
      buttons={MODES.map((value) => ({
        value,
        label: t(MODE_LABEL_KEYS[value]),
        // The check mark shows the selected tab without relying on color alone.
        showSelectedCheck: true,
        disabled,
        labelStyle: styles.segmentLabel,
      }))}
    />
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing("space-2") },
  segmentLabel: { paddingVertical: SEGMENT_LABEL_PADDING },
});
