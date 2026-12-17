import { useTranslation } from "react-i18next";

import { ConfirmSignOutDialog } from "@/components/ConfirmSignOutDialog";
import { ErrorScreen } from "@/components/ErrorScreen";
import { MessageScreen } from "@/components/MessageScreen";
import { useSignOutAction } from "@/components/useSignOutAction";
import { SIGN_OUT_ERROR_ICON, stationsErrorAction } from "@/features/stations/logic/errorAction";
import type { StationsErrorCode } from "@/features/stations/logic/pricesErrors";
import { stationsErrorText } from "@/features/stations/messages";

type Props = {
  code: StationsErrorCode;
  onRetry: () => void;
  /** Puts the cursor into the place field above. */
  onFocusPlace: () => void;
};

/**
 * Error state of the station list. Where retrying cannot help ("outside Germany") the way out is
 * the place field; otherwise see RetryErrorScreen.
 */
export function StationsErrorScreen({ code, onRetry, onFocusPlace }: Props) {
  const { t } = useTranslation();

  if (stationsErrorAction(code) === "focusPlace") {
    return (
      <MessageScreen
        icon="map-marker-off-outline"
        message={stationsErrorText(code)}
        actionLabel={t("stations.place.enter")}
        onAction={onFocusPlace}
      />
    );
  }
  return <RetryErrorScreen code={code} onRetry={onRetry} />;
}

/**
 * Error state with a retry button, also for the station detail. For "unauthorized" signing out
 * comes in addition to retrying, with an account icon instead of "offline".
 */
export function RetryErrorScreen({ code, onRetry }: Omit<Props, "onFocusPlace">) {
  const message = stationsErrorText(code);
  if (stationsErrorAction(code) === "retryWithSignOut") {
    return <ErrorWithSignOut message={message} onRetry={onRetry} />;
  }
  return <ErrorScreen message={message} onRetry={onRetry} />;
}

/** Own component so the sign-out state (progress, error) is gone with the error state. */
function ErrorWithSignOut({ message, onRetry }: { message: string; onRetry: () => void }) {
  const signOut = useSignOutAction(onRetry);

  return (
    <>
      <ErrorScreen
        icon={SIGN_OUT_ERROR_ICON}
        // A failed sign-out replaces the message so it is not lost (M15).
        message={signOut.error ?? message}
        onRetry={signOut.onRetry}
        secondaryAction={signOut.secondaryAction}
      />
      <ConfirmSignOutDialog {...signOut.dialogProps} />
    </>
  );
}
