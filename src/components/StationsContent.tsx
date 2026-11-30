import { useTranslation } from "react-i18next";

import { ErrorScreen } from "@/components/ErrorScreen";
import { FilteredStationsList } from "@/components/FilteredStationsList";
import { LoadingScreen } from "@/components/LoadingScreen";
import { MessageScreen } from "@/components/MessageScreen";
import { NoStations } from "@/components/NoStations";
import { StoredStationsList } from "@/components/StoredStationsList";
import { StationsFiltersFrame } from "@/components/StationsFiltersFrame";
import type { RadiusKm, StationSortOrder } from "@/features/stations/logic/sortStations";
import type { StationsView } from "@/features/stations/logic/stationsView";
import { stationsErrorText } from "@/features/stations/messages";
import type { FuelType, StationsSelection } from "@/features/stations/types";

type LocationProblemView = Extract<StationsView, { kind: "locationProblem" }>;

type Props = {
  view: StationsView;
  selection: StationsSelection;
  approximate: boolean;
  /** The permission was granted since the denied state was shown; offers the search on tap. */
  permissionGranted?: boolean;
  onFuelChange: (fuelType: FuelType) => void;
  onRadiusChange: (radiusKm: RadiusKm) => void;
  onSortChange: (sortOrder: StationSortOrder) => void;
  onLocate: () => void;
  /** Missing while the list is for a searched place. */
  onRelocate?: () => void;
  onRetry: () => void;
  onRefresh: () => void;
  onOpenSettings: () => void;
};

/** One full screen per state of the station search (M15); the state itself is chosen in the logic. */
export function StationsContent({
  view,
  selection,
  approximate,
  permissionGranted = false,
  ...actions
}: Props) {
  const { t } = useTranslation();

  switch (view.kind) {
    case "idle":
      return <Intro onLocate={actions.onLocate} />;
    case "locating":
      return <LoadingScreen label={t("stations.locating")} />;
    case "locationProblem":
      return <LocationProblem view={view} granted={permissionGranted} actions={actions} />;
    case "loading":
    case "error":
      return <PricesPending view={view} selection={selection} actions={actions} />;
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
        <FilteredStationsList
          view={view}
          selection={selection}
          approximate={approximate}
          onFuelChange={actions.onFuelChange}
          onRadiusChange={actions.onRadiusChange}
          onSortChange={actions.onSortChange}
          onRefresh={actions.onRefresh}
          onRetry={actions.onRetry}
        />
      );
    case "storedList":
      return (
        <StoredStationsList
          view={view}
          selection={selection}
          onFuelChange={actions.onFuelChange}
          onRadiusChange={actions.onRadiusChange}
          onSortChange={actions.onSortChange}
          onRefresh={actions.onRefresh}
          onRetry={actions.onRetry}
        />
      );
    default: {
      const exhaustive: never = view;
      return exhaustive;
    }
  }
}

type PricesPendingProps = {
  view: Extract<StationsView, { kind: "loading" | "error" }>;
  selection: StationsSelection;
  actions: Pick<Props, "onFuelChange" | "onRadiusChange" | "onSortChange" | "onRetry">;
};

/** No list yet: the chips stay, so a slow or failed search never locks the radius in. */
function PricesPending({ view, selection, actions }: PricesPendingProps) {
  const { t } = useTranslation();
  return (
    <StationsFiltersFrame
      selection={selection}
      onFuelChange={actions.onFuelChange}
      onRadiusChange={actions.onRadiusChange}
      onSortChange={actions.onSortChange}
    >
      {view.kind === "loading" ? (
        <LoadingScreen label={t("stations.loading")} />
      ) : (
        <ErrorScreen message={stationsErrorText(view.code)} onRetry={actions.onRetry} />
      )}
    </StationsFiltersFrame>
  );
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
  granted: boolean;
  actions: Pick<Props, "onLocate" | "onOpenSettings">;
};

/** "Don't ask again" cannot be asked in the app: settings come first, retrying after coming back. */
function LocationProblem({ view, granted, actions }: LocationProblemProps) {
  const { t } = useTranslation();
  if (granted) {
    return (
      <MessageScreen
        icon="map-marker-check-outline"
        message={`${t("stations.location.granted")} ${t("stations.location.placeHint")}`}
        actionLabel={t("stations.location.searchNearby")}
        onAction={actions.onLocate}
      />
    );
  }
  const needsSettings = view.problem === "denied" && !view.canAskAgain;
  const messageKey = needsSettings
    ? "stations.location.deniedSettings"
    : (`stations.location.${view.problem}` as const);
  const retry = { label: t("common.retry"), onPress: actions.onLocate };

  return (
    <MessageScreen
      icon="map-marker-off-outline"
      message={`${t(messageKey)} ${t("stations.location.placeHint")}`}
      actionLabel={needsSettings ? t("stations.openSettings") : retry.label}
      onAction={needsSettings ? actions.onOpenSettings : retry.onPress}
      secondaryAction={needsSettings ? retry : undefined}
    />
  );
}
