import { useTranslation } from "react-i18next";

import { ErrorScreen } from "@/components/ErrorScreen";
import { LoadingScreen } from "@/components/LoadingScreen";
import { MessageScreen } from "@/components/MessageScreen";
import { NoStations } from "@/components/NoStations";
import { StationsFilters } from "@/components/StationsFilters";
import { StationsList } from "@/components/StationsList";
import type { RadiusKm, StationSortOrder } from "@/features/stations/logic/sortStations";
import type { StationsView } from "@/features/stations/logic/stationsView";
import { stationsErrorText } from "@/features/stations/messages";
import type { FuelType, StationsSelection } from "@/features/stations/types";

type LocationProblemView = Extract<StationsView, { kind: "locationProblem" }>;

type Props = {
  view: StationsView;
  selection: StationsSelection;
  approximate: boolean;
  onFuelChange: (fuelType: FuelType) => void;
  onRadiusChange: (radiusKm: RadiusKm) => void;
  onSortChange: (sortOrder: StationSortOrder) => void;
  onLocate: () => void;
  onRelocate: () => void;
  onRetry: () => void;
  onOpenSettings: () => void;
};

/** One full screen per state of the station search (M15); the state itself is chosen in the logic. */
export function StationsContent({ view, selection, approximate, ...actions }: Props) {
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
      return (
        <NoStations
          radiusKm={selection.radiusKm}
          approximate={approximate}
          onRadiusChange={actions.onRadiusChange}
          onRelocate={actions.onRelocate}
        />
      );
    case "list":
      return (
        <StationsList
          stations={view.list.stations}
          fetchedAt={view.list.fetchedAt}
          selection={selection}
          approximate={approximate}
          filters={
            <StationsFilters
              selection={selection}
              onFuelChange={actions.onFuelChange}
              onRadiusChange={actions.onRadiusChange}
              onSortChange={actions.onSortChange}
            />
          }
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

type LocationProblemProps = {
  view: LocationProblemView;
  actions: Pick<Props, "onLocate" | "onOpenSettings">;
};

/** "Don't ask again" cannot be asked in the app: settings come first, retrying after coming back. */
function LocationProblem({ view, actions }: LocationProblemProps) {
  const { t } = useTranslation();
  const needsSettings = view.problem === "denied" && !view.canAskAgain;
  const messageKey = needsSettings
    ? "stations.location.deniedSettings"
    : (`stations.location.${view.problem}` as const);
  const retry = { label: t("common.retry"), onPress: actions.onLocate };

  return (
    <MessageScreen
      icon="map-marker-off-outline"
      message={t(messageKey)}
      actionLabel={needsSettings ? t("stations.openSettings") : retry.label}
      onAction={needsSettings ? actions.onOpenSettings : retry.onPress}
      secondaryAction={needsSettings ? retry : undefined}
    />
  );
}
