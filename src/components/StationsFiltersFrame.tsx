import type { ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { StationsFilters } from "@/components/StationsFilters";
import type { SavingsSettings } from "@/features/stations/logic/savingsSettings";
import type { RadiusKm, StationSortOrder } from "@/features/stations/logic/sortStations";
import type { FuelType, StationsSelection } from "@/features/stations/types";
import { CHIP_TOUCH_INSET, spacing, useAppTheme } from "@/lib/theme";

type Props = {
  selection: StationsSelection;
  onFuelChange: (fuelType: FuelType) => void;
  onRadiusChange: (radiusKm: RadiusKm) => void;
  onSortChange: (sortOrder: StationSortOrder) => void;
  onSavingsChange: (changes: Partial<SavingsSettings>) => void;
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
      {/* One scroll area for chips and message: at a large font the buttons stay reachable. */}
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.chips}>
          <StationsFilters {...filters} />
        </View>
        {/* A row, so the screen's flex: 1 fills the width and stretches over the height of its
            content. In a column it would collapse in the scroll area and not centre the message. */}
        <View style={styles.body}>{children}</View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1 },
  content: { flexGrow: 1 },
  // Less vertical padding: the chips bring a 48 dp touch area around their 32 dp surface.
  chips: {
    paddingHorizontal: spacing("space-4"),
    paddingVertical: spacing("space-4") - CHIP_TOUCH_INSET,
  },
  body: { flexGrow: 1, flexDirection: "row" },
});
