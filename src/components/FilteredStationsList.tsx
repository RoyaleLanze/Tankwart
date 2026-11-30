import { StationsFilters } from "@/components/StationsFilters";
import { StationsList } from "@/components/StationsList";
import type { RadiusKm, StationSortOrder } from "@/features/stations/logic/sortStations";
import type { StationHighlight } from "@/features/stations/logic/stationHighlight";
import type { FuelType, StationList, StationsSelection } from "@/features/stations/types";

type Props = {
  list: StationList;
  highlight: StationHighlight | null;
  selection: StationsSelection;
  approximate: boolean;
  onFuelChange: (fuelType: FuelType) => void;
  onRadiusChange: (radiusKm: RadiusKm) => void;
  onSortChange: (sortOrder: StationSortOrder) => void;
  refreshing: boolean;
  refreshFailed: boolean;
  onRefresh: () => void;
  onRetry: () => void;
};

/** The station list with its fuel, radius and order chips in the header. */
export function FilteredStationsList({
  list,
  highlight,
  selection,
  approximate,
  onFuelChange,
  onRadiusChange,
  onSortChange,
  ...refresh
}: Props) {
  return (
    <StationsList
      stations={list.stations}
      fetchedAt={list.fetchedAt}
      highlight={highlight}
      selection={selection}
      approximate={approximate}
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
