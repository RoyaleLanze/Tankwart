import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { ActivityIndicator, Button, Icon, List, Text } from "react-native-paper";

import type { LocationAccess } from "@/features/stations/logic/locationAccess";
import { ICON_SIZE, sizes, spacing, useAppTheme } from "@/lib/theme";

import { WrappingButton } from "./WrappingButton";

type Props = {
  /** Undefined while loading or when reading failed. */
  access: LocationAccess | undefined;
  isLoading: boolean;
  /** True during every read, also a retry after an error. */
  isFetching: boolean;
  isError: boolean;
  onRetry: () => void;
  onOpenSettings: () => void;
};

/** "Standort" section of the settings (mockup 7.9): permission status and a way to the system settings. */
export function LocationSection({
  access,
  isLoading,
  isFetching,
  isError,
  onRetry,
  onOpenSettings,
}: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const statusText = access ? accessText(t, access) : undefined;
  return (
    <List.Section>
      <List.Subheader accessibilityRole="header">{t("settings.location.title")}</List.Subheader>
      <View style={styles.content}>
        {/* One stop for TalkBack: label and status are read together. */}
        <View
          style={styles.row}
          accessible
          accessibilityLabel={
            isLoading
              ? t("settings.location.loading")
              : statusText
                ? t("settings.location.accessWithStatus", { status: statusText })
                : t("settings.location.access")
          }
        >
          <Icon source="map-marker-outline" size={ICON_SIZE} color={colors.onSurfaceVariant} />
          <View style={styles.label}>
            <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
              {t("settings.location.access")}
            </Text>
            {statusText ? <Text variant="bodyLarge">{statusText}</Text> : null}
          </View>
          {isFetching ? <ActivityIndicator size="small" /> : null}
        </View>
        {isError && !isFetching ? (
          <View style={styles.row}>
            <Text variant="bodyMedium" style={styles.label} accessibilityLiveRegion="polite">
              {t("settings.location.error")}
            </Text>
            <Button mode="text" onPress={onRetry} contentStyle={styles.buttonContent}>
              {t("common.retry")}
            </Button>
          </View>
        ) : null}
        <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
          {t("settings.location.explanation")}
          {access === "undetermined" ? ` ${t("settings.location.undeterminedHint")}` : ""}
        </Text>
        <WrappingButton
          mode="outlined"
          icon="open-in-new"
          label={t("settings.location.openSettings")}
          onPress={onOpenSettings}
          style={styles.button}
        />
      </View>
    </List.Section>
  );
}

/** Explicit keys instead of a built string, so the typecheck finds a misspelled key. */
function accessText(t: ReturnType<typeof useTranslation>["t"], access: LocationAccess): string {
  switch (access) {
    case "precise":
      return t("settings.location.status.precise");
    case "approximate":
      return t("settings.location.status.approximate");
    case "denied":
      return t("settings.location.status.denied");
    case "undetermined":
      return t("settings.location.status.undetermined");
  }
}

const styles = StyleSheet.create({
  content: { gap: spacing("space-3"), paddingHorizontal: spacing("space-4") },
  row: { flexDirection: "row", alignItems: "center", gap: spacing("space-3") },
  label: { flex: 1 },
  button: { alignSelf: "flex-start" },
  buttonContent: { minHeight: sizes("touch-min") },
});
