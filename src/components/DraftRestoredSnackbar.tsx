import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native";
import { Portal, Snackbar } from "react-native-paper";

import { sizes, spacing } from "@/lib/theme";

type Props = {
  visible: boolean;
  onDiscard: () => void;
  onDismiss: () => void;
};

/** Tells the user that the form was filled from a saved draft (M15) and offers to drop it. */
export function DraftRestoredSnackbar({ visible, onDiscard, onDismiss }: Props) {
  const { t } = useTranslation();
  return (
    <Portal>
      <Snackbar
        visible={visible}
        onDismiss={onDismiss}
        action={{ label: t("refuelingForm.draftDiscard"), onPress: onDiscard }}
        wrapperStyle={styles.snackbar}
      >
        {t("refuelingForm.draftRestored")}
      </Snackbar>
    </Portal>
  );
}

const styles = StyleSheet.create({
  // Above the save button at the bottom of the form, so the message does not cover it.
  snackbar: { bottom: sizes("touch-min") + 2 * spacing("space-4") },
});
