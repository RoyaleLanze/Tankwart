import { useTranslation } from "react-i18next";
import { type LayoutChangeEvent, StyleSheet, View } from "react-native";
import { Button, Text } from "react-native-paper";

import type { ReceiptFieldModel } from "@/features/refuelings/types";
import { sizes, spacing, useAppTheme } from "@/lib/theme";

import { ReceiptPreview } from "./ReceiptPreview";
import { WrappingButton } from "./WrappingButton";

type Props = ReceiptFieldModel & {
  disabled: boolean;
  /** Lets the form scroll the whole block into view, see `useReceiptReveal`. */
  onLayout?: (event: LayoutChangeEvent) => void;
};

/**
 * Receipt photo of the refueling form (M3): take, replace or remove. The photo is only
 * uploaded on save; problems with the camera or the photo are shown here, never swallowed. A
 * failed upload is shown by the form above its save button, saving again repeats it.
 */
export function ReceiptField({
  hasPhoto,
  uri,
  isLoading,
  loadFailed,
  cameraProblem,
  hasPendingChange,
  onTake,
  onRemove,
  onUndoRemove,
  onOpenSettings,
  isOffline = false,
  disabled,
  onLayout,
}: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const hint = (text: string) => (
    <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
      {text}
    </Text>
  );

  const offlineText = isOffline
    ? t(hasPhoto ? "receipt.offlineWithPhoto" : "receipt.offlineHint")
    : undefined;

  const hasHints = cameraProblem !== null || hasPendingChange || offlineText !== undefined;

  return (
    <View style={styles.field} onLayout={onLayout}>
      <Text variant="titleSmall" accessibilityRole="header">
        {t("receipt.title")}
      </Text>
      {hasPhoto && (
        <ReceiptPreview
          key={uri ?? "none"}
          uri={uri}
          isLoading={isLoading}
          loadFailed={loadFailed}
        />
      )}
      {/* Above the buttons so the hint stays in view at the form's end. Always mounted: a live region only announces changes below a node that exists. */}
      <View
        testID="receipt-hints"
        accessibilityLiveRegion="polite"
        style={[styles.hints, !hasHints && styles.emptyHints]}
      >
        {cameraProblem === "denied" && (
          <>
            {hint(t("receipt.cameraDenied"))}
            <WrappingButton
              mode="text"
              icon="cog-outline"
              label={t("receipt.openSettings")}
              onPress={onOpenSettings}
              style={styles.settingsButton}
            />
          </>
        )}
        {cameraProblem === "unavailable" && hint(t("receipt.cameraMissing"))}
        {hasPendingChange && hint(t("receipt.pendingHint"))}
        {offlineText && hint(offlineText)}
      </View>
      <View style={styles.actions}>
        {hasPhoto ? (
          <>
            <Button
              icon="camera-retake-outline"
              onPress={onTake}
              disabled={disabled || isOffline}
              accessibilityLabel={t("receipt.replaceLabel")}
              accessibilityHint={offlineText}
              contentStyle={styles.button}
            >
              {t("receipt.replace")}
            </Button>
            <Button
              icon="delete-outline"
              onPress={onRemove}
              disabled={disabled}
              accessibilityLabel={t("receipt.removeLabel")}
              contentStyle={styles.button}
            >
              {t("receipt.remove")}
            </Button>
          </>
        ) : (
          <>
            <Button
              mode="outlined"
              icon="camera-outline"
              onPress={onTake}
              disabled={disabled || isOffline}
              accessibilityHint={offlineText}
              contentStyle={styles.button}
            >
              {t("receipt.take")}
            </Button>
            {onUndoRemove && (
              <Button
                icon="undo"
                onPress={onUndoRemove}
                disabled={disabled}
                accessibilityLabel={t("receipt.undoRemoveLabel")}
                contentStyle={styles.button}
              >
                {t("receipt.undoRemove")}
              </Button>
            )}
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: spacing("space-2"),
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing("space-2"),
  },
  hints: {
    gap: spacing("space-2"),
  },
  // Stays mounted for TalkBack but takes back the field gap it would add while it is empty.
  emptyHints: {
    marginTop: -spacing("space-2"),
  },
  settingsButton: { alignSelf: "flex-start" },
  button: {
    minHeight: sizes("touch-min"),
  },
});
