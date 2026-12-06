import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Icon, Text } from "react-native-paper";

import { formatApproxKm, formatApproxKmSpoken } from "@/lib/format";
import { ICON_SIZE, spacing, typeStyle, useAppTheme } from "@/lib/theme";

type Props = {
  /** Estimated range of a full tank, or null without an average consumption. */
  rangeKm: number | null;
};

/** "Reichweite voller Tank: ca. 780 km" as one line with an icon; left out without a range. */
export function HomeRangeLine({ rangeKm }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  if (rangeKm === null) return null;

  return (
    <View
      style={styles.line}
      accessible
      accessibilityLabel={`${t("home.rangeSpokenLabel")}: ${formatApproxKmSpoken(rangeKm)}`}
    >
      <Icon source="gas-station-outline" size={ICON_SIZE} color={colors.primary} />
      <Text variant="bodyMedium" style={styles.text}>
        {t("home.range")}:{" "}
        <Text variant="bodyMedium" style={[styles.value, typeStyle("value-md")]}>
          {formatApproxKm(rangeKm)}
        </Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: "row", alignItems: "center", gap: spacing("space-2") },
  text: { flex: 1 },
  value: { fontVariant: ["tabular-nums"] },
});
