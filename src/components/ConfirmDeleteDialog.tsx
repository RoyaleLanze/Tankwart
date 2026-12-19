import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Button, Dialog, Icon, Portal, Text } from "react-native-paper";

import { ICON_SIZE, sizes, spacing, useAppTheme } from "@/lib/theme";

import { WrappingDialogActions } from "./WrappingDialogActions";

type Props = {
  visible: boolean;
  /** The question, e.g. "„Golf“ löschen?". */
  title: string;
  /** Optional extra warning, shown above the message, e.g. what is not saved yet. */
  warning?: string;
  /** What is lost with it. */
  message: string;
  /** Error of the last attempt. The dialog stays open, so the user can try again. */
  error?: string;
  isDeleting: boolean;
  /** The confirm button; "Löschen" unless the action is called otherwise (e.g. "Verwerfen"). */
  confirmLabel?: string;
  onConfirm: () => void;
  onDismiss: () => void;
};

/**
 * Asks before deleting (design system: "Löschen" always opens a confirmation). Dialogs are
 * tinted (elevation level 3, ADR 0013), so every text stays on-surface and the delete button
 * uses error-container. Red text would fall below 4.5:1 there in dark mode.
 */
export function ConfirmDeleteDialog(props: Props) {
  const {
    visible,
    title,
    warning,
    message,
    error,
    isDeleting,
    confirmLabel,
    onConfirm,
    onDismiss,
  } = props;
  const { t } = useTranslation();
  const { colors } = useAppTheme();

  return (
    <Portal>
      {/* No closing while the request runs, so the user still sees an error. */}
      <Dialog visible={visible} onDismiss={onDismiss} dismissable={!isDeleting}>
        <Dialog.Title>{title}</Dialog.Title>
        <Dialog.Content>
          {warning ? (
            <Text variant="bodyMedium" style={styles.warning}>
              {warning}
            </Text>
          ) : null}
          <Text variant="bodyMedium">{message}</Text>
          {/* Always mounted: a live region only announces changes below a node that exists. */}
          <View accessibilityLiveRegion="assertive">
            {error ? (
              <View style={styles.error}>
                <Icon source="alert-circle-outline" size={ICON_SIZE} color={colors.error} />
                <Text variant="bodyMedium" style={styles.errorText}>
                  {error}
                </Text>
              </View>
            ) : null}
          </View>
        </Dialog.Content>
        <WrappingDialogActions>
          <Button onPress={onDismiss} disabled={isDeleting} contentStyle={styles.buttonContent}>
            {t("common.cancel")}
          </Button>
          <Button
            mode="contained"
            buttonColor={colors.errorContainer}
            textColor={colors.onErrorContainer}
            onPress={onConfirm}
            loading={isDeleting}
            disabled={isDeleting}
            // Paper's Button sets its own accessibilityState, so "busy" can only be spoken.
            accessibilityLabel={isDeleting ? t("common.deleting") : undefined}
            contentStyle={styles.buttonContent}
          >
            {confirmLabel ?? t("common.delete")}
          </Button>
        </WrappingDialogActions>
      </Dialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  warning: {
    marginBottom: spacing("space-2"),
  },
  error: {
    // No gap on the content: the always mounted wrapper above is empty without an error.
    marginTop: spacing("space-3"),
    flexDirection: "row",
    gap: spacing("space-2"),
  },
  errorText: {
    flex: 1,
  },
  buttonContent: {
    minHeight: sizes("touch-min"),
  },
});
