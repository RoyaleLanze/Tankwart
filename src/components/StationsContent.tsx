import { useTranslation } from "react-i18next";

import { EmptyStations } from "@/components/EmptyStations";
import { FilteredStationsList } from "@/components/FilteredStationsList";
import { LoadingScreen } from "@/components/LoadingScreen";
import { MessageScreen } from "@/components/MessageScreen";
import { StoredStationsList } from "@/components/StoredStationsList";
import { StationsErrorScreen } from "@/components/StationsErrorScreen";
import { StationsFiltersFrame } from "@/components/StationsFiltersFrame";
import type { SavingsSettings } from "@/features/stations/logic/savingsSettings";
import type { RadiusKm, StationSortOrder } from "@/features/stations/logic/sortStations";
import type { StationsView } from "@/features/stations/logic/stationsView";
import type { FuelType, StationsSelection } from "@/features/stations/types";

type LocationProblemView = Extract<StationsView, { kind: "locationProblem" }>;

type Props = {
  view: StationsView;
  selection: StationsSelection;
  approximate: boolean;
  onFuelChange: (fuelType: FuelType) => void;
  onRadiusChange: (radiusKm: RadiusKm) => void;
  onSortChange: (sortOrder: StationSortOrder) => void;
  onSavingsChange: (changes: Partial<SavingsSettings>) => void;
  onLocate: () => void;
  /** Missing while the list is for a searched place. */
  onRelocate?: () => void;
  onRetry: () => void;
  onRefresh: () => void;
  onOpenSettings: () => void;
  /** Puts the cursor into the place field above (error "outside Germany"). */
  onFocusPlace: () => void;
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
    case "permissionGranted":
      return <PermissionGranted onLocate={actions.onLocate} />;
    case "loading":
    case "error":
      return <PricesPending view={view} selection={selection} actions={actions} />;
    case "empty":
      return (
        <EmptyStations
          view={view}
          radiusKm={selection.radiusKm}
          approximate={approximate}
          onRadiusChange={actions.onRadiusChange}
          onRelocate={actions.onRelocate}
          onRetry={actions.onRetry}
          onRefresh={actions.onRefresh}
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
          onSavingsChange={actions.onSavingsChange}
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
          onSavingsChange={actions.onSavingsChange}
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
  actions: Pick<
    Props,
    | "onFuelChange"
    | "onRadiusChange"
    | "onSortChange"
    | "onSavingsChange"
    | "onRetry"
    | "onFocusPlace"
  >;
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
      onSavingsChange={actions.onSavingsChange}
    >
      {view.kind === "loading" ? (
        <LoadingScreen label={t("stations.loading")} />
      ) : (
        <StationsErrorScreen
          code={view.code}
          onRetry={actions.onRetry}
          onFocusPlace={actions.onFocusPlace}
        />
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

/** Back from the settings with the permission: the search starts on tap only (M9). */
function PermissionGranted({ onLocate }: { onLocate: () => void }) {
  const { t } = useTranslation();
  return (
    <MessageScreen
      icon="map-marker-check-outline"
      message={t("stations.location.granted")}
      actionLabel={t("stations.location.searchNearby")}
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
      message={`${t(messageKey)} ${t("stations.location.placeHint")}`}
      actionLabel={needsSettings ? t("stations.openSettings") : retry.label}
      onAction={needsSettings ? actions.onOpenSettings : retry.onPress}
      secondaryAction={needsSettings ? retry : undefined}
    />
  );
}
