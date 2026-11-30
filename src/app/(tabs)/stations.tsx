import { Linking, StyleSheet, View } from "react-native";

import { PlaceChoices } from "@/components/PlaceChoices";
import { PlaceSearchPanel } from "@/components/PlaceSearchPanel";
import { StationsContent } from "@/components/StationsContent";
import { useLocationAccess } from "@/features/stations/hooks/useLocationAccess";
import { useNearbyStations } from "@/features/stations/hooks/useNearbyStations";
import { isPermissionGrantedAfterDenial } from "@/features/stations/logic/permissionGranted";

/**
 * Stations around the device or a searched place (M9). Locating and the price request start on
 * a tap, never on mount. The place field stays above every state (also without the location
 * permission, M15); several matching places replace the list until one is picked. Every state
 * of the search has its own screen (M15), see StationsContent.
 */
export default function StationsScreen() {
  const search = useNearbyStations();
  const { access } = useLocationAccess();
  const { placeSearch } = search;

  return (
    <View style={styles.screen}>
      <PlaceSearchPanel placeSearch={placeSearch} />
      {placeSearch.choices ? (
        <PlaceChoices
          places={placeSearch.choices}
          onChoose={placeSearch.onChoose}
          onCancel={placeSearch.onCancelChoice}
        />
      ) : (
        <StationsContent
          view={search.view}
          selection={search.selection}
          approximate={search.approximate}
          permissionGranted={isPermissionGrantedAfterDenial(search.view, access)}
          onFuelChange={search.setFuelType}
          onRadiusChange={search.setRadiusKm}
          onSortChange={search.setSortOrder}
          onLocate={search.locate}
          onRelocate={search.relocate}
          onRetry={search.retry}
          onRefresh={() => void search.refresh()}
          onOpenSettings={() => void Linking.openSettings()}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1 } });
