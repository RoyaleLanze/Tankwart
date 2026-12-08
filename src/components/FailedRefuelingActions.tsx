import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Button } from "react-native-paper";

import { sizes, spacing } from "@/lib/theme";

import { ConfirmDeleteDialog } from "./ConfirmDeleteDialog";

type Props = {
  /** Only after a network error or an expired sign-in; a rejected one has to be corrected. */
  canResend: boolean;
  onCorrect: () => void;
  onResend: () => void;
  /** Runs after the user confirmed. */
  onDiscard: () => void;
};

/**
 * What the user can do with a refueling whose send failed (ADR 0023): correct it in the form,
 * send it again, or discard it after a confirmation, as it is lost then. The likely next step is
 * the filled button: sending again where it can help, else correcting.
 */
export function FailedRefuelingActions({ canResend, onCorrect, onResend, onDiscard }: Props) {
  const { t } = useTranslation();
  const [isConfirming, setIsConfirming] = useState(false);

  function confirm() {
    setIsConfirming(false);
    onDiscard();
  }

  return (
    <View style={styles.actions}>
      <Button
        mode={canResend ? "outlined" : "contained"}
        icon="pencil-outline"
        onPress={onCorrect}
        contentStyle={styles.buttonContent}
      >
        {t("refuelings.sync.correct")}
      </Button>
      {canResend ? (
        <Button
          mode="contained"
          icon="send-outline"
          onPress={onResend}
          contentStyle={styles.buttonContent}
        >
          {t("refuelings.sync.resend")}
        </Button>
      ) : null}
      <Button
        mode="text"
        icon="delete-outline"
        onPress={() => setIsConfirming(true)}
        contentStyle={styles.buttonContent}
      >
        {t("refuelings.sync.discard")}
      </Button>
      <ConfirmDeleteDialog
        visible={isConfirming}
        title={t("refuelings.sync.discardTitle")}
        message={t("refuelings.sync.discardMessage")}
        confirmLabel={t("refuelings.sync.discard")}
        // Same dialog as deleting; discarding is local and instant, so it is never busy.
        isDeleting={false}
        onConfirm={confirm}
        onDismiss={() => setIsConfirming(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  actions: {
    gap: spacing("space-2"),
  },
  buttonContent: {
    minHeight: sizes("touch-min"),
  },
});
