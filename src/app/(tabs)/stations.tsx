import { useTranslation } from "react-i18next";

import { ErrorScreen } from "@/components/ErrorScreen";
import { LoadingScreen } from "@/components/LoadingScreen";
import { MessageScreen } from "@/components/MessageScreen";
import { StationsList } from "@/components/StationsList";
import { useNearbyStations } from "@/features/stations/hooks/useNearbyStations";
import { stationsErrorText } from "@/features/stations/messages";

/**
 * Stations around the device (M9). Locating and the price request start on a tap, never on
 * mount. Every state of the search has its own screen (M15), the choice is made in the logic.
 */
export default function StationsScreen() {
  const { t } = useTranslation();
  const { view, list, fuelType, radiusKm, approximate, locate, retry } = useNearbyStations();

  switch (view.kind) {
    case "idle":
      return (
        <MessageScreen
          icon="map-marker-outline"
          message={t("stations.intro")}
          actionLabel={t("stations.useLocation")}
          onAction={locate}
        />
      );
    case "locating":
      return <LoadingScreen label={t("stations.locating")} />;
    case "locationProblem":
      return (
        <MessageScreen
          icon="map-marker-off-outline"
          message={t(`stations.location.${view.problem}`)}
          actionLabel={t("common.retry")}
          onAction={locate}
        />
      );
    case "loading":
      return <LoadingScreen label={t("stations.loading")} />;
    case "error":
      return (
        <ErrorScreen
          message={stationsErrorText(view.code)}
          onRetry={retry}
          secondaryAction={{ label: t("stations.relocate"), onPress: locate }}
        />
      );
    case "empty":
      return (
        <MessageScreen
          icon="gas-station-off-outline"
          message={t("stations.empty", { radius: radiusKm })}
          actionLabel={t("stations.relocate")}
          onAction={locate}
        />
      );
    case "list":
      return list ? (
        <StationsList
          stations={list.stations}
          fuelType={fuelType}
          radiusKm={radiusKm}
          fetchedAt={list.fetchedAt}
          approximate={approximate}
        />
      ) : null;
  }
}
