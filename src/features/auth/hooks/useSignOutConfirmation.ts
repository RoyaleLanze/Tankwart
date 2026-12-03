import { useRef, useState } from "react";

/**
 * Puts a confirmation in front of a sign-out. `dialogProps` go to `ConfirmSignOutDialog`.
 * The dialog stays tappable while it fades out, so a repeated confirm is ignored.
 */
export function useSignOutConfirmation(signOut: () => void) {
  const [visible, setVisible] = useState(false);
  const confirmed = useRef(false);

  function requestSignOut() {
    confirmed.current = false;
    setVisible(true);
  }

  function onConfirm() {
    if (confirmed.current) return;
    confirmed.current = true;
    setVisible(false);
    signOut();
  }

  return {
    requestSignOut,
    dialogProps: { visible, onConfirm, onDismiss: () => setVisible(false) },
  };
}
