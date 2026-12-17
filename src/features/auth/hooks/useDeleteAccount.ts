import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { signOut } from "../api/authApi";
import { deleteAccount, DeleteAccountError } from "../api/deleteAccountApi";
import { deleteAccountErrorText } from "../messages";

/**
 * The delete-account flow of the settings (ADR 0025): confirmation dialog, request and sign-out.
 * `dialogProps` fit ConfirmDeleteDialog as they are. Signing out ends the session, then the root
 * layout shows the login screen and clears what is stored on the device, as after any sign-out.
 * The dialog stays open on an error, so the user can try again. Only the answer "already deleted"
 * counts as success besides a 200: any other auth error (e.g. an expired token) leaves the account
 * in place, so it is shown and nothing is signed out. After success `isDeleting` stays true until
 * the root layout leaves the screen, so the button does not flash active.
 */
export function useDeleteAccount() {
  const { t } = useTranslation();
  const [isConfirming, setIsConfirming] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // A second tap can arrive before the re-render that disables the button.
  const isRunning = useRef(false);

  function close() {
    setIsConfirming(false);
    setError(null); // An old error must not show up in the next dialog.
  }

  async function confirm() {
    if (isRunning.current) return;
    isRunning.current = true;
    setIsDeleting(true);
    setError(null);
    const failure = await deleteAndSignOut();
    if (failure === null) return;
    setError(failure);
    isRunning.current = false;
    setIsDeleting(false);
  }

  /** Returns the error text, or null once the user is signed out. */
  async function deleteAndSignOut(): Promise<string | null> {
    try {
      await deleteAccount();
    } catch (caught) {
      const code = caught instanceof DeleteAccountError ? caught.code : "unknown";
      // 410 after a lost 200: the user is gone already, so go on. Any other code, including
      // unauthorized, means the account still exists.
      if (code !== "alreadyDeleted") return deleteAccountErrorText(code);
    }
    try {
      await signOut();
      return null;
    } catch {
      // The account is gone already. A retry gets "already deleted" and signs out again.
      return t("settings.deleteAccount.errors.signOutFailed");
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
