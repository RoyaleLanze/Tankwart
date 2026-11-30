import { StationsFilters } from "@/components/StationsFilters";
import { StationsList } from "@/components/StationsList";
import type { RadiusKm, StationSortOrder } from "@/features/stations/logic/sortStations";
import type { StationsView } from "@/features/stations/logic/stationsView";
import type { FuelType, StationsSelection } from "@/features/stations/types";

type ListView = Extract<StationsView, { kind: "list" }>;

type Props = {
  /** The list state of the screen: list, highlight and refresh flags. */
  view: ListView;
  selection: StationsSelection;
  approximate: boolean;
  fromPlace: boolean;
  onFuelChange: (fuelType: FuelType) => void;
  onRadiusChange: (radiusKm: RadiusKm) => void;
  onSortChange: (sortOrder: StationSortOrder) => void;
  onRefresh: () => void;
  onRetry: () => void;
};

/** The station list with its fuel, radius and order chips in the header. */
export function FilteredStationsList({
  view,
  selection,
  approximate,
  fromPlace,
  onFuelChange,
  onRadiusChange,
  onSortChange,
  ...refresh
}: Props) {
  return (
    <StationsList
      stations={view.list.stations}
      fetchedAt={view.list.fetchedAt}
      highlight={view.highlight}
      refreshing={view.refreshing}
      refreshFailed={view.refreshFailed}
      selection={selection}
      approximate={approximate}
      showPlaceCredit={fromPlace}
      {...refresh}
      filters={
        <StationsFilters
          selection={selection}
          onFuelChange={onFuelChange}
          onRadiusChange={onRadiusChange}
          onSortChange={onSortChange}
        />
      }
    />
  );
}
