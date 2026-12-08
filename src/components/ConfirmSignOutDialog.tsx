import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native";
import { Button, Dialog, Portal, Text } from "react-native-paper";

import { sizes, spacing } from "@/lib/theme";

type Props = {
  visible: boolean;
  onConfirm: () => void;
  onDismiss: () => void;
  /** Refuelings in the queue (waiting or failed); signing out drops them (ADR 0023). */
  unsentCount: number;
};

/**
 * Asks before signing out, because signing out deletes what is stored on the device, for
 * example a refueling draft (ADR 0010) and the refuelings not sent yet. With unsent ones, their
 * count comes first and what to do instead; the general example would only distract.
 * Cancel is the dismiss action (back button, tap outside).
 */
export function ConfirmSignOutDialog({ visible, onConfirm, onDismiss, unsentCount }: Props) {
  const { t } = useTranslation();

  return (
    <Portal>
      <Dialog visible={visible} onDismiss={onDismiss}>
        <Dialog.Title>{t("auth.signOutConfirmTitle")}</Dialog.Title>
        <Dialog.Content style={styles.content}>
          {unsentCount > 0 ? (
            <>
              <Text variant="bodyMedium">{t("auth.signOutUnsent", { count: unsentCount })}</Text>
              <Text variant="bodyMedium">
                {t("auth.signOutUnsentHint", { count: unsentCount })}
              </Text>
            </>
          ) : (
            <Text variant="bodyMedium">{t("auth.signOutConfirmMessage")}</Text>
          )}
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onDismiss} contentStyle={styles.buttonContent}>
            {t("common.cancel")}
          </Button>
          <Button onPress={onConfirm} testID="sign-out-confirm" contentStyle={styles.buttonContent}>
            {t("auth.signOut")}
          </Button>
        </Dialog.Actions>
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
