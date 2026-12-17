import { useTranslation } from "react-i18next";

import { ConfirmSignOutDialog } from "@/components/ConfirmSignOutDialog";
import { RefreshFailedBanner } from "@/components/RefreshFailedBanner";
import { useSignOutAction } from "@/components/useSignOutAction";
import { SIGN_OUT_ERROR_ICON, stationsErrorAction } from "@/features/stations/logic/errorAction";
import type { StationsErrorCode } from "@/features/stations/logic/pricesErrors";

type Props = {
  /** Why the refresh failed, if known. */
  code?: StationsErrorCode;
  /** The text for a failure that signing out cannot help with. */
  message: string;
  /** When the prices on screen are from; the text for "unauthorized" names it. */
  time: string;
  onRetry: () => void;
  retrying: boolean;
};

/**
 * RefreshFailedBanner for the station screens: for "unauthorized" it offers signing out in
 * addition to retrying (same rule as StationsErrorScreen), otherwise it is the plain banner.
 */
export function StationsRefreshBanner({ code, message, time, ...banner }: Props) {
  if (code && stationsErrorAction(code) === "retryWithSignOut") {
    return <BannerWithSignOut time={time} {...banner} />;
  }
  return <RefreshFailedBanner message={message} {...banner} />;
}

/** Own component so the sign-out state is gone with the banner. */
function BannerWithSignOut({
  time,
  onRetry,
  retrying,
}: Pick<Props, "time" | "onRetry" | "retrying">) {
  const { t } = useTranslation();
  const signOut = useSignOutAction(onRetry);

  return (
    <>
      <RefreshFailedBanner
        icon={SIGN_OUT_ERROR_ICON}
        // A failed sign-out replaces the message so it is not lost (M15).
        message={signOut.error ?? t("stations.refreshFailedUnauthorized", { time: time })}
        onRetry={signOut.onRetry}
        retrying={retrying}
        secondaryAction={signOut.secondaryAction}
      />
      <ConfirmSignOutDialog {...signOut.dialogProps} />
    </>
  );
}
