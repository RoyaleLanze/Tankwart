import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";

import { MessageScreen } from "@/components/MessageScreen";

/**
 * Unknown deep link (tankwart://irgendwas). Expo Router renders this route next to the guarded
 * screens, so it shows no user data. The way home is guarded: signed out it ends on the login.
 */
export default function NotFoundScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <MessageScreen
      icon="map-marker-question-outline"
      message={t("common.pageNotFound")}
      actionLabel={t("common.toHome")}
      onAction={() => router.replace("/")}
    />
  );
}
