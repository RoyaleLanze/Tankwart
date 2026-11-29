import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import { ChoiceChips } from "@/components/ChoiceChips";
import {
  RADIUS_OPTIONS_KM,
  type RadiusKm,
  type StationSortOrder,
} from "@/features/stations/logic/sortStations";
import type { StationsSelection } from "@/features/stations/types";
import { FUEL_TYPES } from "@/features/vehicles/logic/vehicleSchema";
import { FUEL_TYPE_LABELS } from "@/features/vehicles/messages";
import { spacing } from "@/lib/theme";

const SORT_ORDERS = ["price", "distance"] as const satisfies readonly StationSortOrder[];

type RadiusChipsProps = { radiusKm: RadiusKm; onChange: (radiusKm: RadiusKm) => void };

/** The radius steps of M9 (2, 5, 10, 25 km); also used alone in the empty state. */
export function RadiusChips({ radiusKm, onChange }: RadiusChipsProps) {
  const { t } = useTranslation();
  const options = RADIUS_OPTIONS_KM.map((value) => ({
    value,
    label: t("stations.filters.radiusOption", { radius: value }),
  }));
  return (
    <ChoiceChips
      label={t("stations.filters.radius")}
      options={options}
      value={radiusKm}
      onChange={onChange}
    />
  );
}

type Props = {
  selection: StationsSelection;
  onFuelChange: (fuelType: StationsSelection["fuelType"]) => void;
  onRadiusChange: (radiusKm: RadiusKm) => void;
  onSortChange: (sortOrder: StationsSelection["sortOrder"]) => void;
};

/** Chips for fuel, radius and order above the list. Fuel and order only re-sort, radius searches anew. */
export function StationsFilters({ selection, onFuelChange, onRadiusChange, onSortChange }: Props) {
  const { t } = useTranslation();
  const fuelOptions = FUEL_TYPES.map((value) => ({ value, label: FUEL_TYPE_LABELS[value] }));
  const sortOptions = SORT_ORDERS.map((value) => ({
    value,
    label: t(`stations.filters.sortOption.${value}`),
  }));
  return (
    <View style={styles.filters}>
      <ChoiceChips
        label={t("stations.filters.fuel")}
        options={fuelOptions}
        value={selection.fuelType}
        onChange={onFuelChange}
      />
      <RadiusChips radiusKm={selection.radiusKm} onChange={onRadiusChange} />
      <ChoiceChips
        label={t("stations.filters.sort")}
        options={sortOptions}
        value={selection.sortOrder}
        onChange={onSortChange}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // 32 dp chips with 8 dp hit slop each: 16 dp apart keeps the 48 dp touch areas of two rows apart.
  filters: { gap: spacing("space-4") },
});
