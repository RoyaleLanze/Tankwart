import { useTranslation } from "react-i18next";

import { FilteredStationsList } from "@/components/FilteredStationsList";
import type { RadiusKm, StationSortOrder } from "@/features/stations/logic/sortStations";
import type { StationsView } from "@/features/stations/logic/stationsView";
import type { FuelType, StationsSelection } from "@/features/stations/types";
import { formatFetchedAt } from "@/lib/format";

type Props = {
  view: Extract<StationsView, { kind: "storedList" }>;
  selection: StationsSelection;
  onFuelChange: (fuelType: FuelType) => void;
  onRadiusChange: (radiusKm: RadiusKm) => void;
  onSortChange: (sortOrder: StationSortOrder) => void;
  onRefresh: () => void;
  onRetry: () => void;
};

/**
 * The list stored on the device after a failed search (M15): the banner says that the prices
 * are old, when they were fetched and what the distances refer to, with a retry.
 */
export function StoredStationsList({ view, ...rest }: Props) {
  const { t } = useTranslation();
  const { origin, list } = view;
  const originText =
    origin.kind === "place"
      ? t("stations.stored.originPlace", { label: origin.label })
      : t("stations.stored.originDevice");

  return (
    <FilteredStationsList
      view={{
        kind: "list",
        list,
        highlight: null, // old prices must not be advertised as "cheapest now"
        fromPlace: origin.kind === "place",
        refreshing: false,
        refreshFailed: true,
      }}
      approximate={false}
      refreshFailedMessage={t("stations.stored.banner", {
        fetched: formatFetchedAt(list.fetchedAt),
        origin: originText,
      })}
      {...rest}
    />
  );
}
