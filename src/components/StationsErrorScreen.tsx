import { useTranslation } from "react-i18next";

import { ErrorScreen } from "@/components/ErrorScreen";
import { MessageScreen } from "@/components/MessageScreen";
import { useSignOut } from "@/features/auth/hooks/useSignOut";
import { stationsErrorAction } from "@/features/stations/logic/errorAction";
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
 * the place field; for "unauthorized" signing out comes in addition to retrying.
 */
export function StationsErrorScreen({ code, onRetry, onFocusPlace }: Props) {
  const { t } = useTranslation();
  const message = stationsErrorText(code);

  switch (stationsErrorAction(code)) {
    case "focusPlace":
      return (
        <MessageScreen
          icon="map-marker-off-outline"
          message={message}
          actionLabel={t("stations.place.search")}
          onAction={onFocusPlace}
        />
      );
    case "retryWithSignOut":
      return <ErrorWithSignOut message={message} onRetry={onRetry} />;
    case "retry":
      return <ErrorScreen message={message} onRetry={onRetry} />;
  }
}

/** Own component so the sign-out state (progress, error) is gone with the error state. */
function ErrorWithSignOut({ message, onRetry }: { message: string; onRetry: () => void }) {
  const { t } = useTranslation();
  const { signOut, isSigningOut, error } = useSignOut();

  return (
    <ErrorScreen
      // A failed sign-out replaces the message so it is not lost (M15).
      message={error ?? message}
      onRetry={onRetry}
      secondaryAction={{ label: t("auth.signOut"), onPress: signOut, loading: isSigningOut }}
    />
  );
}
