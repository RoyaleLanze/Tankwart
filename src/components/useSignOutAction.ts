import { useTranslation } from "react-i18next";

import { useSignOut } from "@/features/auth/hooks/useSignOut";
import { useSignOutConfirmation } from "@/features/auth/hooks/useSignOutConfirmation";
import { useUnsentRefuelingCount } from "@/features/refuelings/hooks/queueRefuelingMutation";

const SIGN_OUT_ICON = "logout";

/**
 * The "Abmelden" way out of an error state, with the same confirmation as in the settings:
 * signing out drops the draft and refuelings not sent yet. Render `ConfirmSignOutDialog` with
 * `dialogProps`. A failed sign-out gives `error` (shown instead of the message); retrying
 * clears it, so the message of the new failure is not hidden behind an old one.
 */
export function useSignOutAction(onRetry: () => void) {
  return useSignOutActionWithCount(onRetry, useUnsentRefuelingCount());
}

/** Like `useSignOutAction`, for where the count of unsent refuelings comes from elsewhere. */
export function useSignOutActionWithCount(onRetry: () => void, unsentCount: number) {
  const { t } = useTranslation();
  const { signOut, isSigningOut, error, clearError } = useSignOut();
  const { requestSignOut, dialogProps } = useSignOutConfirmation(signOut);

  return {
    error,
    onRetry: () => {
      clearError();
      onRetry();
    },
    secondaryAction: {
      label: t("auth.signOut"),
      icon: SIGN_OUT_ICON,
      onPress: requestSignOut,
      loading: isSigningOut,
    },
    dialogProps: { ...dialogProps, unsentCount },
  };
}
