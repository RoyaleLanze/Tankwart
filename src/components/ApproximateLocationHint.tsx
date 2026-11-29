import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Icon, Text } from "react-native-paper";

import { ICON_SIZE, radius, spacing, useAppTheme } from "@/lib/theme";

/** Tells the user that the position is only approximate, so the distances are too. */
export function ApproximateLocationHint() {
  const { t } = useTranslation();
  const { colors } = useAppTheme();

  return (
    <View style={[styles.hint, { backgroundColor: colors.primaryContainer }]}>
      <Icon source="map-marker-alert-outline" size={ICON_SIZE} color={colors.onPrimaryContainer} />
      <Text variant="bodyMedium" style={[styles.hintText, { color: colors.onPrimaryContainer }]}>
        {t("stations.location.approximate")}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hint: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing("space-3"),
    padding: spacing("space-3"),
    borderRadius: radius("radius-md"),
  },
  hintText: { flex: 1 },
});
