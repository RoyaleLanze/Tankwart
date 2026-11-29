import { useTranslation } from "react-i18next";

import { ErrorScreen } from "@/components/ErrorScreen";
import { FilteredStationsList } from "@/components/FilteredStationsList";
import { LoadingScreen } from "@/components/LoadingScreen";
import { MessageScreen } from "@/components/MessageScreen";
import { NoStations } from "@/components/NoStations";
import { PlaceProblem } from "@/components/PlaceProblem";
import { PlaceSearchField, type PlaceSearchProps } from "@/components/PlaceSearchField";
import { RadiusChipsFrame } from "@/components/RadiusChipsFrame";
import type { RadiusKm, StationSortOrder } from "@/features/stations/logic/sortStations";
import type { StationsView } from "@/features/stations/logic/stationsView";
import { stationsErrorText } from "@/features/stations/messages";
import type { FuelType, StationsSelection } from "@/features/stations/types";

type LocationProblemView = Extract<StationsView, { kind: "locationProblem" }>;

type Props = {
  view: StationsView;
  selection: StationsSelection;
  approximate: boolean;
  /** The typed place the list is for; null for the device location. */
  originPlace: string | null;
  placeSearch: PlaceSearchProps;
  onFuelChange: (fuelType: FuelType) => void;
  onRadiusChange: (radiusKm: RadiusKm) => void;
  onSortChange: (sortOrder: StationSortOrder) => void;
  onLocate: () => void;
  onRelocate: () => void;
  onRetry: () => void;
  onOpenSettings: () => void;
};

/** One full screen per state of the station search (M15); the state itself is chosen in the logic. */
export function StationsContent({
  view,
  selection,
  approximate,
  originPlace,
  placeSearch,
  ...actions
}: Props) {
  const { t } = useTranslation();

  switch (view.kind) {
    case "idle":
      return <Intro onLocate={actions.onLocate} placeSearch={placeSearch} />;
    case "locating":
      return <LoadingScreen label={t("stations.locating")} />;
    case "geocoding":
      return <LoadingScreen label={t("stations.place.searching")} />;
    case "locationProblem":
      return <LocationProblem view={view} actions={actions} placeSearch={placeSearch} />;
    case "placeProblem":
      return (
        <PlaceProblem problem={view.problem} onLocate={actions.onLocate} search={placeSearch} />
      );
    case "loading":
    case "error":
      return <PricesPending view={view} radiusKm={selection.radiusKm} actions={actions} />;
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
          list={view.list}
          selection={selection}
          approximate={approximate}
          originPlace={originPlace}
          placeSearch={placeSearch}
          onFuelChange={actions.onFuelChange}
          onRadiusChange={actions.onRadiusChange}
          onSortChange={actions.onSortChange}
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
  radiusKm: RadiusKm;
  actions: Pick<Props, "onRadiusChange" | "onRetry">;
};

/** No list yet: the radius chips stay, so a slow or failed search never locks the radius in. */
function PricesPending({ view, radiusKm, actions }: PricesPendingProps) {
  const { t } = useTranslation();
  return (
    <RadiusChipsFrame radiusKm={radiusKm} onRadiusChange={actions.onRadiusChange}>
      {view.kind === "loading" ? (
        <LoadingScreen label={t("stations.loading")} />
      ) : (
        <ErrorScreen message={stationsErrorText(view.code)} onRetry={actions.onRetry} />
      )}
    </RadiusChipsFrame>
  );
}

function Intro({ onLocate, placeSearch }: { onLocate: () => void; placeSearch: PlaceSearchProps }) {
  const { t } = useTranslation();
  return (
    <MessageScreen
      icon="map-marker-outline"
      message={t("stations.intro")}
      actionLabel={t("stations.useLocation")}
      onAction={onLocate}
    >
      <PlaceSearchField {...placeSearch} />
    </MessageScreen>
  );
}

type LocationProblemProps = {
  view: LocationProblemView;
  actions: Pick<Props, "onLocate" | "onOpenSettings">;
  /** The way out without the device location (M15). */
  placeSearch: PlaceSearchProps;
};

/** "Don't ask again" cannot be asked in the app: settings come first, retrying after coming back. */
function LocationProblem({ view, actions, placeSearch }: LocationProblemProps) {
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
    >
      <PlaceSearchField {...placeSearch} />
    </MessageScreen>
  );
}
