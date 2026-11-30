import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { ActivityIndicator, Button, Icon, List, Text } from "react-native-paper";

import type { LocationAccess } from "@/features/stations/logic/locationAccess";
import { ICON_SIZE, sizes, spacing, useAppTheme } from "@/lib/theme";

type Props = {
  /** Undefined while loading or when reading failed. */
  access: LocationAccess | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onOpenSettings: () => void;
};

/** "Standort" section of the settings (mockup 7.9): permission status and a way to the system settings. */
export function LocationSection({ access, isLoading, isError, onRetry, onOpenSettings }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  return (
    <List.Section>
      <List.Subheader accessibilityRole="header">{t("settings.location.title")}</List.Subheader>
      <View style={styles.content}>
        <View style={styles.row}>
          <Icon source="map-marker-outline" size={ICON_SIZE} color={colors.onSurfaceVariant} />
          <Text variant="bodyLarge" style={styles.label}>
            {t("settings.location.access")}
          </Text>
          {isLoading ? (
            <ActivityIndicator size="small" accessibilityLabel={t("settings.location.loading")} />
          ) : access ? (
            <Text variant="labelLarge">{t(`settings.location.status.${access}`)}</Text>
          ) : null}
        </View>
        {isError ? (
          <View style={styles.row}>
            <Text variant="bodyMedium" style={styles.label} accessibilityLiveRegion="polite">
              {t("settings.location.error")}
            </Text>
            <Button mode="text" onPress={onRetry}>
              {t("common.retry")}
            </Button>
          </View>
        ) : null}
        <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
          {t("settings.location.explanation")}
        </Text>
        <Button
          mode="outlined"
          icon="open-in-new"
          onPress={onOpenSettings}
          style={styles.button}
          contentStyle={styles.buttonContent}
        >
          {t("settings.location.openSettings")}
        </Button>
      </View>
    </List.Section>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing("space-3"), paddingHorizontal: spacing("space-4") },
  row: { flexDirection: "row", alignItems: "center", gap: spacing("space-3") },
  label: { flex: 1 },
  button: { alignSelf: "flex-start" },
  buttonContent: { minHeight: sizes("touch-min") },
});
