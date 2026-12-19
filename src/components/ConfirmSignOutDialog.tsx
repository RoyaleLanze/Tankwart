import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native";
import { Button, Dialog, Portal, Text } from "react-native-paper";

import { sizes, spacing } from "@/lib/theme";

import { WrappingDialogActions } from "./WrappingDialogActions";

type Props = {
  visible: boolean;
  onConfirm: () => void;
  onDismiss: () => void;
  /** Refuelings in the queue (waiting or failed); signing out drops them (ADR 0023). */
  unsentCount: number;
  /** What to do instead of signing out; the default points to the history, which not every screen has. */
  unsentHintKey?: "auth.signOutUnsentHint" | "auth.signOutUnsentHintOffline";
};

/**
 * Asks before signing out, because signing out deletes what is stored on the device, for
 * example a refueling draft (ADR 0010) and the refuelings not sent yet. With unsent ones, their
 * count comes first, then what to do instead, then the general draft warning.
 * Cancel is the dismiss action (back button, tap outside).
 */
export function ConfirmSignOutDialog({
  visible,
  onConfirm,
  onDismiss,
  unsentCount,
  unsentHintKey = "auth.signOutUnsentHint",
}: Props) {
  const { t } = useTranslation();

  return (
    <Portal>
      <Dialog visible={visible} onDismiss={onDismiss}>
        <Dialog.Title>{t("auth.signOutConfirmTitle")}</Dialog.Title>
        <Dialog.Content style={styles.content}>
          {unsentCount > 0 ? (
            <>
              <Text variant="bodyMedium">{t("auth.signOutUnsent", { count: unsentCount })}</Text>
              <Text variant="bodyMedium">{t(unsentHintKey, { count: unsentCount })}</Text>
            </>
          ) : null}
          <Text variant="bodyMedium">{t("auth.signOutConfirmMessage")}</Text>
        </Dialog.Content>
        <WrappingDialogActions>
          <Button onPress={onDismiss} contentStyle={styles.buttonContent}>
            {t("common.cancel")}
          </Button>
          <Button onPress={onConfirm} testID="sign-out-confirm" contentStyle={styles.buttonContent}>
            {t("auth.signOut")}
          </Button>
        </WrappingDialogActions>
      </Dialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing("space-2"),
  },
  buttonContent: {
    minHeight: sizes("touch-min"),
  },
});
