import { useRouter } from "expo-router";
import { Linking } from "react-native";

import { StationsContent } from "@/components/StationsContent";
import { useNearbyStations } from "@/features/stations/hooks/useNearbyStations";

/**
 * Stations around the device (M9). Locating and the price request start on a tap, never on
 * mount. Every state of the search has its own screen (M15), see StationsContent.
 */
export default function StationsScreen() {
  const router = useRouter();
  const search = useNearbyStations();

  return (
    <StationsContent
      view={search.view}
      selection={search.selection}
      approximate={search.approximate}
      onFuelChange={search.setFuelType}
      onRadiusChange={search.setRadiusKm}
      onSortChange={search.setSortOrder}
      onLocate={search.locate}
      onRelocate={search.relocate}
      onRetry={search.retry}
      onRefresh={() => void search.refresh()}
      onOpenSettings={() => void Linking.openSettings()}
      onStationPress={(stationId) => router.navigate(`/stations/${stationId}`)}
    />
  );
}
