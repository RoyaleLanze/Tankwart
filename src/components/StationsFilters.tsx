import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import { ChoiceChips } from "@/components/ChoiceChips";
import { FilterMenuChip } from "@/components/FilterMenuChip";
import { TankShareChip } from "@/components/TankShareChip";
import type { SavingsSettings } from "@/features/stations/logic/savingsSettings";
import {
  RADIUS_OPTIONS_KM,
  type RadiusKm,
  type StationSortOrder,
} from "@/features/stations/logic/sortStations";
import type { StationsSelection } from "@/features/stations/types";
import { FUEL_TYPES } from "@/features/vehicles/logic/vehicleSchema";
import { FUEL_TYPE_LABELS } from "@/features/vehicles/messages";
import { spacing } from "@/lib/theme";

const SORT_ORDERS = ["price", "distance", "savings"] as const satisfies readonly StationSortOrder[];

type RadiusChipsProps = { radiusKm: RadiusKm; onChange: (radiusKm: RadiusKm) => void };

function useRadiusOptions() {
  const { t } = useTranslation();
  return RADIUS_OPTIONS_KM.map((value) => ({
    value,
    label: t("stations.filters.radiusOption", { radius: value }),
  }));
}

/** The radius steps of M9 (2, 5, 10, 25 km) as visible choices; used alone in the empty state. */
export function RadiusChips({ radiusKm, onChange }: RadiusChipsProps) {
  const { t } = useTranslation();
  const options = useRadiusOptions();
  return (
    <ChoiceChips
      label={t("stations.filters.radius")}
      options={options}
      value={radiusKm}
      onChange={onChange}
    />
  );
}

/** The chosen values and the callbacks to change them; one object instead of five props to pass down. */
export type StationsFilterControl = {
  selection: StationsSelection;
  onFuelChange: (fuelType: StationsSelection["fuelType"]) => void;
  onRadiusChange: (radiusKm: RadiusKm) => void;
  onSortChange: (sortOrder: StationsSelection["sortOrder"]) => void;
  onSavingsChange: (changes: Partial<SavingsSettings>) => void;
};

/**
 * Dropdown chips for fuel, radius, order and tank share in one row. Fuel, order and tank share
 * only re-sort or recalculate, radius searches anew.
 */
export function StationsFilters({
  selection,
  onFuelChange,
  onRadiusChange,
  onSortChange,
  onSavingsChange,
}: StationsFilterControl) {
  const { t } = useTranslation();
  const radiusOptions = useRadiusOptions();
  const fuelOptions = FUEL_TYPES.map((value) => ({ value, label: FUEL_TYPE_LABELS[value] }));
  const sortOptions = SORT_ORDERS.map((value) => ({
    value,
    label: t(`stations.filters.sortOption.${value}`),
  }));
  return (
    <View style={styles.filters}>
      <FilterMenuChip
        groupLabel={t("stations.filters.fuel")}
        options={fuelOptions}
        value={selection.fuelType}
        onChange={onFuelChange}
      />
      <FilterMenuChip
        groupLabel={t("stations.filters.radius")}
        options={radiusOptions}
        value={selection.radiusKm}
        onChange={onRadiusChange}
      />
      <FilterMenuChip
        groupLabel={t("stations.filters.sort")}
        options={sortOptions}
        value={selection.sortOrder}
        onChange={onSortChange}
      />
      <TankShareChip settings={selection} onChange={onSavingsChange} />
    </View>
  );
}

const styles = StyleSheet.create({
  // Wraps at a large font. The chips bring their own 48 dp touch area, so the rows need no gap.
  filters: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: spacing("space-2"),
  },
});
