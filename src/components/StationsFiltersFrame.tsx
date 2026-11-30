import type { ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { StationsFilters } from "@/components/StationsFilters";
import type { RadiusKm, StationSortOrder } from "@/features/stations/logic/sortStations";
import type { FuelType, StationsSelection } from "@/features/stations/types";
import { spacing, useAppTheme } from "@/lib/theme";

type Props = {
  selection: StationsSelection;
  onFuelChange: (fuelType: FuelType) => void;
  onRadiusChange: (radiusKm: RadiusKm) => void;
  onSortChange: (sortOrder: StationSortOrder) => void;
  /** The loading or error screen below the chips. */
  children: ReactNode;
};

/**
 * Keeps the chips above a screen that has no list: a new radius starts a new search, so without
 * the chips a slow or failed search would leave no way back to a radius that has results.
 * Fuel and order are there too, so the choice can be made while the prices load.
 */
export function StationsFiltersFrame({ children, ...filters }: Props) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.frame, { backgroundColor: colors.background }]}>
      <ScrollView style={styles.chips} contentContainerStyle={styles.chipsContent}>
        <StationsFilters {...filters} />
      </ScrollView>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1 },
  // Three chip rows may not fit above the message on a small screen or with large text.
  chips: { flexGrow: 0 },
  chipsContent: { padding: spacing("space-4") },
});
