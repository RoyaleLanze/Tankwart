import { StationsFilters, type StationsFilterControl } from "@/components/StationsFilters";
import { StationsList } from "@/components/StationsList";
import type { StationsView } from "@/features/stations/logic/stationsView";

type ListView = Extract<StationsView, { kind: "list" }>;

type Props = {
  /** The list state of the screen: list, highlight and refresh flags. */
  view: ListView;
  filters: StationsFilterControl;
  approximate: boolean;
  /** Replaces the banner text of a failed refresh. */
  refreshFailedMessage?: string;
  onRefresh: () => void;
  onRetry: () => void;
};

/** The station list with its fuel, radius and order chips in the header. */
export function FilteredStationsList({
  view,
  filters,
  approximate,
  refreshFailedMessage,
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
      selection={filters.selection}
      approximate={approximate}
      showPlaceCredit={view.fromPlace}
      {...refresh}
      filters={<StationsFilters {...filters} />}
    />
  );
}
