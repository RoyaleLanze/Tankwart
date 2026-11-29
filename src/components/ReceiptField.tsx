import { useTranslation } from "react-i18next";
import { Image, StyleSheet, View } from "react-native";
import { ActivityIndicator, Button, Text } from "react-native-paper";

import type { ReceiptFieldModel } from "@/features/refuelings/types";
import { radius, sizes, spacing, useAppTheme } from "@/lib/theme";

const PREVIEW_HEIGHT = 160;

type Props = ReceiptFieldModel & {
  /** Saves again; the refueling is stored already, so only the photo change is repeated. */
  onRetry: () => void;
  disabled: boolean;
};

/**
 * Receipt photo of the refueling form (M3): take, replace or remove. The photo is only
 * uploaded on save; problems with the camera or the photo are shown here, never swallowed.
 */
export function ReceiptField({
  hasPhoto,
  uri,
  isLoading,
  loadFailed,
  cameraProblem,
  changeFailed,
  onTake,
  onRemove,
  onOpenSettings,
  onRetry,
  disabled,
}: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const message = (
    key: "receipt.loadFailed" | "receipt.cameraDenied" | "receipt.cameraMissing",
  ) => (
    <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
      {t(key)}
    </Text>
  );

  return (
    <View style={styles.field}>
      <Text variant="titleSmall">{t("receipt.title")}</Text>
      {hasPhoto && (
        <View style={[styles.preview, { backgroundColor: colors.surfaceVariant }]}>
          {uri ? (
            <Image
              source={{ uri }}
              style={styles.image}
              resizeMode="contain"
              accessible
              accessibilityRole="image"
              accessibilityLabel={t("receipt.photoLabel")}
            />
          ) : null}
          {isLoading && <ActivityIndicator accessibilityLabel={t("receipt.loading")} />}
          {loadFailed && message("receipt.loadFailed")}
        </View>
      )}
      <View style={styles.actions}>
        {hasPhoto ? (
          <>
            <Button
              icon="camera-retake-outline"
              onPress={onTake}
              disabled={disabled}
              contentStyle={styles.button}
            >
              {t("receipt.replace")}
            </Button>
            <Button
              icon="delete-outline"
              onPress={onRemove}
              disabled={disabled}
              contentStyle={styles.button}
            >
              {t("receipt.remove")}
            </Button>
          </>
        ) : (
          <Button
            mode="outlined"
            icon="camera-outline"
            onPress={onTake}
            disabled={disabled}
            contentStyle={styles.button}
          >
            {t("receipt.take")}
          </Button>
        )}
      </View>
      {cameraProblem === "denied" && (
        <>
          {message("receipt.cameraDenied")}
          <Button icon="cog-outline" onPress={onOpenSettings} contentStyle={styles.button}>
            {t("receipt.openSettings")}
          </Button>
        </>
      )}
      {cameraProblem === "unavailable" && message("receipt.cameraMissing")}
      {changeFailed && (
        <Button
          mode="contained-tonal"
          icon="refresh"
          onPress={onRetry}
          disabled={disabled}
          contentStyle={styles.button}
        >
          {t("receipt.retry")}
        </Button>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: spacing("space-2"),
  },
  preview: {
    height: PREVIEW_HEIGHT,
    borderRadius: radius("radius-md"),
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing("space-2"),
  },
  button: {
    minHeight: sizes("touch-min"),
  },
});
