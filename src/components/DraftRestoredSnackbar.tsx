import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native";
import { Snackbar } from "react-native-paper";

import { sizes } from "@/lib/theme";

type Props = {
  visible: boolean;
  onDiscard: () => void;
  onDismiss: () => void;
};

/**
 * Tells the user that the form was filled from a saved draft (M15) and offers to drop it. It sits
 * in the layout of the form (slot `notice` of RefuelingForm), not over it: the fields above shrink
 * instead of hiding behind the message.
 */
export function DraftRestoredSnackbar({ visible, onDiscard, onDismiss }: Props) {
  const { t } = useTranslation();
  return (
    <Snackbar
      visible={visible}
      onDismiss={onDismiss}
      action={{
        label: t("refuelingForm.draftDiscard"),
        onPress: onDiscard,
        style: styles.action,
        contentStyle: styles.action,
      }}
      wrapperStyle={styles.snackbar}
    >
      {t("refuelingForm.draftRestored")}
    </Snackbar>
  );
}

const styles = StyleSheet.create({
  // Paper's text button is 40 dp high; the touch target must be at least touch-min.
  action: { minHeight: sizes("touch-min") },
  // In the layout flow instead of floating at the bottom; the form's own safe area is enough.
  snackbar: { position: "relative", paddingBottom: 0 },
});
