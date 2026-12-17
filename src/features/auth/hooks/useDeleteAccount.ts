import { useState } from "react";
import { useTranslation } from "react-i18next";

import { signOut } from "../api/authApi";
import { deleteAccount, DeleteAccountError } from "../api/deleteAccountApi";
import { authErrorCode } from "../logic/authErrors";
import { authServerErrorText, deleteAccountErrorText } from "../messages";

/**
 * The delete-account flow of the settings (ADR 0025): confirmation dialog, request and sign-out.
 * `dialogProps` fit ConfirmDeleteDialog as they are. Signing out ends the session, then the root
 * layout shows the login screen and clears what is stored on the device, as after any sign-out.
 * The dialog stays open on an error, so the user can try again.
 */
export function useDeleteAccount() {
  const { t } = useTranslation();
  const [isConfirming, setIsConfirming] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function close() {
    setIsConfirming(false);
    setError(null); // An old error must not show up in the next dialog.
  }

  async function confirm() {
    setIsDeleting(true);
    setError(null);
    try {
      await deleteAccount();
    } catch (caught) {
      const code = caught instanceof DeleteAccountError ? caught.code : "unknown";
      // 401 after a lost 200: the user is deleted already and the session invalid, so go on.
      if (code !== "unauthorized") {
        setError(deleteAccountErrorText(code));
        setIsDeleting(false);
        return;
      }
    }
    try {
      await signOut();
    } catch (caught) {
      // The account is gone already, so this error is about the sign-out, not the deletion.
      setError(authServerErrorText(authErrorCode(caught)));
    } finally {
      setIsDeleting(false);
    }
  }

  return {
    open: () => setIsConfirming(true),
    dialogProps: {
      visible: isConfirming,
      title: t("settings.deleteAccount.title"),
      message: t("settings.deleteAccount.message"),
      confirmLabel: t("settings.deleteAccount.confirm"),
      error: error ?? undefined,
      isDeleting,
      onConfirm: () => void confirm(),
      onDismiss: close,
    },
  };
}
