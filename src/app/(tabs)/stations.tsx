import { useRef } from "react";
import { Linking, StyleSheet, View } from "react-native";

import { PlaceChoices } from "@/components/PlaceChoices";
import { PlaceSearchPanel, type PlaceFieldRef } from "@/components/PlaceSearchPanel";
import { StationsContent } from "@/components/StationsContent";
import type { StationsFilterControl } from "@/components/StationsFilters";
import { useLocationAccess } from "@/features/stations/hooks/useLocationAccess";
import { useNearbyStations } from "@/features/stations/hooks/useNearbyStations";
import { withGrantedPermission } from "@/features/stations/logic/permissionGranted";
import { useFocusAfterCancel, type ViewRef } from "@/lib/useFocusAfterCancel";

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
  const placeField: PlaceFieldRef = useRef(null);

  // After the keyboard was dismissed the field is still focused and focus() alone does nothing:
  // blur first, so RN forgets the focus and the following focus() reaches the field again.
  const focusPlaceField = () => {
    placeField.current?.blur();
    placeField.current?.focus();
  };

  const filters: StationsFilterControl = {
    selection: search.selection,
    onFuelChange: search.setFuelType,
    onRadiusChange: search.setRadiusKm,
    onSortChange: search.setSortOrder,
    onSavingsChange: search.setSavings,
  };

  const a11yTarget: ViewRef = useRef(null);
  const cancelChoice = useFocusAfterCancel(
    placeSearch.choices !== null,
    placeSearch.onCancelChoice,
    a11yTarget,
  );

  return (
    <View style={styles.screen}>
      <PlaceSearchPanel
        placeSearch={placeSearch}
        fieldRef={placeField}
        a11yTargetRef={a11yTarget}
      />
      {placeSearch.choices ? (
        <PlaceChoices
          places={placeSearch.choices}
          onChoose={placeSearch.onChoose}
          onCancel={cancelChoice}
        />
      ) : (
        <StationsContent
          view={withGrantedPermission(search.view, access)}
          filters={filters}
          approximate={search.approximate}
          onLocate={search.locate}
          onRelocate={search.relocate}
          onRetry={search.retry}
          onRefresh={() => void search.refresh()}
          onOpenSettings={() => void Linking.openSettings()}
          onFocusPlace={focusPlaceField}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1 } });
