import { useTranslation } from "react-i18next";

import { FilteredStationsList } from "@/components/FilteredStationsList";
import type { SavingsSettings } from "@/features/stations/logic/savingsSettings";
import type { RadiusKm, StationSortOrder } from "@/features/stations/logic/sortStations";
import type { StationsView } from "@/features/stations/logic/stationsView";
import type { FuelType, StationsSelection } from "@/features/stations/types";

type Props = {
  view: Extract<StationsView, { kind: "storedList" }>;
  selection: StationsSelection;
  onFuelChange: (fuelType: FuelType) => void;
  onRadiusChange: (radiusKm: RadiusKm) => void;
  onSortChange: (sortOrder: StationSortOrder) => void;
  onSavingsChange: (changes: Partial<SavingsSettings>) => void;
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
  const { placeLabel, radiusKm } = origin;
  const originText = placeLabel
    ? t("stations.stored.originPlace", { label: placeLabel, radius: radiusKm })
    : t("stations.stored.originDevice", { radius: radiusKm });

  return (
    <FilteredStationsList
      view={{
        kind: "list",
        list,
        highlight: null, // old prices must not be advertised as "cheapest now"
        fromPlace: placeLabel !== null,
        refreshing: view.refreshing,
        refreshFailed: true,
      }}
      approximate={false}
      refreshFailedMessage={t("stations.stored.banner", { origin: originText })}
      {...rest}
    />
  );
}
