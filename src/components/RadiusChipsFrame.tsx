import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { RadiusChips } from "@/components/StationsFilters";
import type { RadiusKm } from "@/features/stations/logic/sortStations";
import { spacing, useAppTheme } from "@/lib/theme";

type Props = {
  radiusKm: RadiusKm;
  onRadiusChange: (radiusKm: RadiusKm) => void;
  /** The loading or error screen below the chips. */
  children: ReactNode;
};

/**
 * Keeps the radius chips above a screen that has no list: a new radius starts a new search, so
 * without the chips a slow or failed search would leave no way back to a radius that has results.
 */
export function RadiusChipsFrame({ radiusKm, onRadiusChange, children }: Props) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.frame, { backgroundColor: colors.background }]}>
      <View style={styles.chips}>
        <RadiusChips radiusKm={radiusKm} onChange={onRadiusChange} />
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1 },
  chips: { padding: spacing("space-4") },
});
