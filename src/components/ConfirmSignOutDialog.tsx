import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native";
import { Button, Dialog, Portal, Text } from "react-native-paper";

import { sizes } from "@/lib/theme";

type Props = {
  visible: boolean;
  onConfirm: () => void;
  onDismiss: () => void;
};

/**
 * Asks before signing out, because signing out deletes what is stored on the device, for
 * example a refueling draft (ADR 0010). Cancel is the dismiss action (back button, tap outside).
 */
export function ConfirmSignOutDialog({ visible, onConfirm, onDismiss }: Props) {
  const { t } = useTranslation();

  return (
    <Portal>
      <Dialog visible={visible} onDismiss={onDismiss}>
        <Dialog.Title>{t("auth.signOutConfirmTitle")}</Dialog.Title>
        <Dialog.Content>
          <Text variant="bodyMedium">{t("auth.signOutConfirmMessage")}</Text>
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
  buttonContent: {
    minHeight: sizes("touch-min"),
  },
});
