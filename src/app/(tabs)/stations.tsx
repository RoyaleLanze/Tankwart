import { Linking } from "react-native";

import { StationsContent } from "@/components/StationsContent";
import { useNearbyStations } from "@/features/stations/hooks/useNearbyStations";

/**
 * Stations around the device (M9). Locating and the price request start on a tap, never on
 * mount. Every state of the search has its own screen (M15), see StationsContent.
 */
export default function StationsScreen() {
  const { view, fuelType, radiusKm, approximate, locate, relocate, retry } = useNearbyStations();

  return (
    <StationsContent
      view={view}
      fuelType={fuelType}
      radiusKm={radiusKm}
      approximate={approximate}
      onLocate={locate}
      onRelocate={relocate}
      onRetry={retry}
      onOpenSettings={() => void Linking.openSettings()}
    />
  );
}
