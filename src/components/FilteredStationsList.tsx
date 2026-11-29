import { useTranslation } from "react-i18next";
import { Text } from "react-native-paper";

import { PlaceSearchField, type PlaceSearchProps } from "@/components/PlaceSearchField";
import { StationsFilters } from "@/components/StationsFilters";
import { StationsList } from "@/components/StationsList";
import type { RadiusKm, StationSortOrder } from "@/features/stations/logic/sortStations";
import type { FuelType, StationList, StationsSelection } from "@/features/stations/types";

type Props = {
  list: StationList;
  selection: StationsSelection;
  approximate: boolean;
  /** The typed place the list is for; null for the device location. */
  originPlace: string | null;
  placeSearch: PlaceSearchProps;
  onFuelChange: (fuelType: FuelType) => void;
  onRadiusChange: (radiusKm: RadiusKm) => void;
  onSortChange: (sortOrder: StationSortOrder) => void;
};

/** The station list; its header has the place field, where the list is centered, and the chips. */
export function FilteredStationsList({
  list,
  selection,
  approximate,
  originPlace,
  placeSearch,
  onFuelChange,
  onRadiusChange,
  onSortChange,
}: Props) {
  const { t } = useTranslation();
  const origin = originPlace
    ? t("stations.origin.place", { place: originPlace })
    : t("stations.origin.device");
  return (
    <StationsList
      stations={list.stations}
      fetchedAt={list.fetchedAt}
      selection={selection}
      approximate={approximate}
      filters={
        <>
          <PlaceSearchField {...placeSearch} />
          <Text variant="bodyMedium" accessibilityLiveRegion="polite">
            {origin}
          </Text>
          <StationsFilters
            selection={selection}
            onFuelChange={onFuelChange}
            onRadiusChange={onRadiusChange}
            onSortChange={onSortChange}
          />
        </>
      }
    />
  );
}
