import { useTranslation } from "react-i18next";

import { RefreshFailedBanner } from "@/components/RefreshFailedBanner";
import { useSignOut } from "@/features/auth/hooks/useSignOut";
import { SIGN_OUT_ERROR_ICON, stationsErrorAction } from "@/features/stations/logic/errorAction";
import type { StationsErrorCode } from "@/features/stations/logic/pricesErrors";

type Props = {
  /** Why the refresh failed, if known. */
  code?: StationsErrorCode;
  /** The text for a failure that signing out cannot help with. */
  message: string;
  onRetry: () => void;
  retrying: boolean;
};

/**
 * RefreshFailedBanner for the station screens: for "unauthorized" it offers signing out in
 * addition to retrying (same rule as StationsErrorScreen), otherwise it is the plain banner.
 */
export function StationsRefreshBanner({ code, message, ...banner }: Props) {
  if (code && stationsErrorAction(code) === "retryWithSignOut") {
    return <BannerWithSignOut {...banner} />;
  }
  return <RefreshFailedBanner message={message} {...banner} />;
}

/** Own component so the sign-out state is gone with the banner. */
function BannerWithSignOut(banner: Omit<Props, "code" | "message">) {
  const { t } = useTranslation();
  const { signOut, isSigningOut, error } = useSignOut();

  return (
    <RefreshFailedBanner
      {...banner}
      icon={SIGN_OUT_ERROR_ICON}
      // A failed sign-out replaces the message so it is not lost (M15).
      message={error ?? t("stations.refreshFailedUnauthorized")}
      secondaryAction={{ label: t("auth.signOut"), onPress: signOut, loading: isSigningOut }}
    />
  );
}
