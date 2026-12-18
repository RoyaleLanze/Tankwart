import { StationsFilters } from "@/components/StationsFilters";
import { StationsList } from "@/components/StationsList";
import type { SavingsSettings } from "@/features/stations/logic/savingsSettings";
import type { RadiusKm, StationSortOrder } from "@/features/stations/logic/sortStations";
import type { StationsView } from "@/features/stations/logic/stationsView";
import type { FuelType, StationsSelection } from "@/features/stations/types";

type ListView = Extract<StationsView, { kind: "list" }>;

type Props = {
  /** The list state of the screen: list, highlight and refresh flags. */
  view: ListView;
  selection: StationsSelection;
  approximate: boolean;
  /** Replaces the banner text of a failed refresh. */
  refreshFailedMessage?: string;
  onFuelChange: (fuelType: FuelType) => void;
  onRadiusChange: (radiusKm: RadiusKm) => void;
  onSortChange: (sortOrder: StationSortOrder) => void;
  onSavingsChange: (changes: Partial<SavingsSettings>) => void;
  onRefresh: () => void;
  onRetry: () => void;
};

/** The station list with its fuel, radius and order chips in the header. */
export function FilteredStationsList({
  view,
  selection,
  approximate,
  refreshFailedMessage,
  onFuelChange,
  onRadiusChange,
  onSortChange,
  onSavingsChange,
  ...refresh
}: Props) {
  return (
    <StationsList
      stations={view.list.stations}
      fetchedAt={view.list.fetchedAt}
      highlight={view.highlight}
      refreshing={view.refreshing}
      refreshFailed={view.refreshFailed}
      refreshFailedMessage={refreshFailedMessage}
      failureCode={view.failureCode}
      selection={selection}
      approximate={approximate}
      showPlaceCredit={view.fromPlace}
      {...refresh}
      filters={
        <StationsFilters
          selection={selection}
          onFuelChange={onFuelChange}
          onRadiusChange={onRadiusChange}
          onSortChange={onSortChange}
          onSavingsChange={onSavingsChange}
        />
      }
    />
  );
}
