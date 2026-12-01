import { useTranslation } from "react-i18next";

import { ErrorScreen } from "@/components/ErrorScreen";
import { MessageScreen } from "@/components/MessageScreen";
import { stationsErrorAction } from "@/features/stations/logic/errorAction";
import type { StationsErrorCode } from "@/features/stations/logic/pricesErrors";
import { stationsErrorText } from "@/features/stations/messages";

type Props = {
  code: StationsErrorCode;
  /** Why signing out failed; replaces the message so it is not lost (M15). */
  signOutError: string | null;
  onRetry: () => void;
  onFocusPlace: () => void;
  onSignOut: () => void;
};

/**
 * Error state of the station list. Retrying only fits where a later try can work; for
 * "outside Germany" the way out is the place field, for an expired session it is signing out.
 */
export function StationsErrorScreen({
  code,
  signOutError,
  onRetry,
  onFocusPlace,
  onSignOut,
}: Props) {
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
    case "signOut":
      return (
        <MessageScreen
          icon="account-off-outline"
          message={signOutError ?? message}
          actionLabel={t("auth.signOut")}
          onAction={onSignOut}
        />
      );
    case "retry":
      return <ErrorScreen message={message} onRetry={onRetry} />;
  }
}
