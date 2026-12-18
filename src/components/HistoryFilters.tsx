import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import { FilterMenuChip } from "@/components/FilterMenuChip";
import {
  ALL_STATIONS,
  DEFAULT_HISTORY_PERIOD,
  HISTORY_PERIODS,
  type HistoryFilters as Filters,
  type HistoryPeriod,
  type StationOption,
} from "@/features/refuelings/logic/historyFilter";
import { CHIP_TOUCH_INSET, spacing, useAppTheme } from "@/lib/theme";

type Props = {
  filters: Filters;
  stations: readonly StationOption[];
  onStationChange: (stationKey: string) => void;
  onPeriodChange: (period: HistoryPeriod) => void;
};

/** Dropdown chips above the history: station of the user's own refuelings and period. */
export function HistoryFilters({ filters, stations, onStationChange, onPeriodChange }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const allStationsLabel = t("history.filters.allStations");
  const stationOptions = [
    { value: ALL_STATIONS, label: allStationsLabel },
    ...stations.map((station) => ({ value: station.key, label: station.name })),
  ];
  const periodOptions = HISTORY_PERIODS.map((value) => ({
    value,
    label: t(`history.filters.period.${value}`),
  }));
  return (
    <View style={[styles.filters, { backgroundColor: colors.background }]}>
      <FilterMenuChip
        groupLabel={t("history.filters.station")}
        options={stationOptions}
        value={filters.stationKey}
        onChange={onStationChange}
        highlighted={filters.stationKey !== ALL_STATIONS}
        // A chosen station or period must not move the chips: the chips keep their default width.
        defaultText={allStationsLabel}
      />
      <FilterMenuChip
        groupLabel={t("history.filters.periodGroup")}
        options={periodOptions}
        value={filters.period}
        onChange={onPeriodChange}
        highlighted={filters.period !== DEFAULT_HISTORY_PERIOD}
        defaultText={t(`history.filters.period.${DEFAULT_HISTORY_PERIOD}`)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Wraps at a large font. The chips bring their own 48 dp touch area, so there is no row gap and
  // the vertical padding is reduced by what the touch area adds around the 32 dp chip.
  filters: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: spacing("space-2"),
    paddingHorizontal: spacing("space-4"),
    paddingVertical: spacing("space-4") - CHIP_TOUCH_INSET,
  },
});
