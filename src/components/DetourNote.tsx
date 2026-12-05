import type { StyleProp, TextStyle } from "react-native";
import { useTranslation } from "react-i18next";
import { Text } from "react-native-paper";

import type { DetourMode } from "@/features/stations/logic/stationCost";
import { useAppTheme } from "@/lib/theme";

type Props = {
  /** The reason the detour is not counted: the user turned it off, or the consumption is unknown. */
  reason: Exclude<DetourMode, "included">;
  style?: StyleProp<TextStyle>;
};

/**
 * "Ohne Umweg gerechnet (…)": a neutral note in words, so a limitation of the calculation is
 * never only visible by what is missing (ADR 0022). Shared by the savings line and the detail.
 */
export function DetourNote({ reason, style }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  return (
    <Text variant="bodySmall" style={[{ color: colors.onSurfaceVariant }, style]}>
      {t(reason === "off" ? "detour.noteOff" : "detour.noteUnknown")}
    </Text>
  );
}
