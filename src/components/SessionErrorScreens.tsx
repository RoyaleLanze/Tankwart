import { useTranslation } from "react-i18next";

import {
  useAllUnsentRefuelingCount,
  useUnsentRefuelingCount,
} from "@/features/refuelings/hooks/queueRefuelingMutation";
import { LOAD_ERROR_TEXT } from "@/features/vehicles/messages";

import { ConfirmSignOutDialog } from "./ConfirmSignOutDialog";
import { ErrorScreen } from "./ErrorScreen";
import { useSignOutActionWithCount } from "./useSignOutAction";

type Props = { onRetry: () => void };

/**
 * The stored session could not be renewed (server unreachable). Outside the user id provider,
 * so the unsent refuelings are counted without it. Signing out works offline.
 */
export function SessionUnreachableScreen({ onRetry }: Props) {
  const { t } = useTranslation();
  return (
    <SignOutErrorScreen
      message={t("auth.sessionUnreachable")}
      onRetry={onRetry}
      unsentCount={useAllUnsentRefuelingCount()}
    />
  );
}

/** The vehicles could not be loaded. Signing out is the way out when it keeps failing (M14). */
export function VehiclesLoadErrorScreen({ onRetry }: Props) {
  return (
    <SignOutErrorScreen
      message={LOAD_ERROR_TEXT}
      onRetry={onRetry}
      unsentCount={useUnsentRefuelingCount()}
    />
  );
}

type SignOutErrorProps = Props & { message: string; unsentCount: number };

// Own component so the sign-out state (progress, error) is gone with the error state. A failed
// sign-out shows beside the message, so neither is lost (M15). The unsent refuelings are sent by
// themselves once the connection is back, and there is no history here to check them in.
function SignOutErrorScreen({ message, onRetry, unsentCount }: SignOutErrorProps) {
  const signOut = useSignOutActionWithCount(onRetry, unsentCount);

  return (
    <>
      <ErrorScreen
        message={message}
        secondaryError={signOut.error}
        onRetry={signOut.onRetry}
        retryDisabled={signOut.isSigningOut}
        secondaryAction={signOut.secondaryAction}
      />
      <ConfirmSignOutDialog
        {...signOut.dialogProps}
        unsentHintKey="auth.signOutUnsentHintOffline"
      />
    </>
  );
}
