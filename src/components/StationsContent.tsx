import { useTranslation } from "react-i18next";

import { ErrorScreen } from "@/components/ErrorScreen";
import { LoadingScreen } from "@/components/LoadingScreen";
import { MessageScreen } from "@/components/MessageScreen";
import { StationsList } from "@/components/StationsList";
import type { StationsView } from "@/features/stations/logic/stationsView";
import { stationsErrorText } from "@/features/stations/messages";
import type { FuelType } from "@/features/stations/types";

type LocationProblemView = Extract<StationsView, { kind: "locationProblem" }>;

type Props = {
  view: StationsView;
  fuelType: FuelType;
  radiusKm: number;
  approximate: boolean;
  onLocate: () => void;
  onRelocate: () => void;
  onRetry: () => void;
  onOpenSettings: () => void;
};

/** One full screen per state of the station search (M15); the state itself is chosen in the logic. */
export function StationsContent({ view, fuelType, radiusKm, approximate, ...actions }: Props) {
  const { t } = useTranslation();

  switch (view.kind) {
    case "idle":
      return <Intro onLocate={actions.onLocate} />;
    case "locating":
      return <LoadingScreen label={t("stations.locating")} />;
    case "locationProblem":
      return <LocationProblem view={view} actions={actions} />;
    case "loading":
      return <LoadingScreen label={t("stations.loading")} />;
    case "error":
      return <ErrorScreen message={stationsErrorText(view.code)} onRetry={actions.onRetry} />;
    case "empty":
      return <NoStations radiusKm={radiusKm} onRelocate={actions.onRelocate} />;
    case "list":
      return (
        <StationsList
          stations={view.list.stations}
          fetchedAt={view.list.fetchedAt}
          fuelType={fuelType}
          radiusKm={radiusKm}
          approximate={approximate}
        />
      );
    default: {
      const exhaustive: never = view;
      return exhaustive;
    }
  }
}

function Intro({ onLocate }: { onLocate: () => void }) {
  const { t } = useTranslation();
  return (
    <MessageScreen
      icon="map-marker-outline"
      message={t("stations.intro")}
      actionLabel={t("stations.useLocation")}
      onAction={onLocate}
    />
  );
}

function NoStations({ radiusKm, onRelocate }: { radiusKm: number; onRelocate: () => void }) {
  const { t } = useTranslation();
  return (
    <MessageScreen
      icon="gas-station-off-outline"
      message={t("stations.empty", { radius: radiusKm })}
      actionLabel={t("stations.relocate")}
      onAction={onRelocate}
    />
  );
}

type LocationProblemProps = {
  view: LocationProblemView;
  actions: Pick<Props, "onLocate" | "onOpenSettings">;
};

/** "Don't ask again" cannot be retried in the app, only the system settings can allow the location. */
function LocationProblem({ view, actions }: LocationProblemProps) {
  const { t } = useTranslation();
  const needsSettings = view.problem === "denied" && !view.canAskAgain;
  const messageKey = needsSettings
    ? "stations.location.deniedSettings"
    : (`stations.location.${view.problem}` as const);

  return (
    <MessageScreen
      icon="map-marker-off-outline"
      message={t(messageKey)}
      actionLabel={needsSettings ? t("stations.openSettings") : t("common.retry")}
      onAction={needsSettings ? actions.onOpenSettings : actions.onLocate}
    />
  );
}
