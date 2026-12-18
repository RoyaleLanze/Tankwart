import { useState } from "react";

import {
  effectiveFilters,
  type HistoryFilters,
  type HistoryPeriod,
  NO_HISTORY_FILTERS,
  type StationOption,
} from "../logic/historyFilter";

/**
 * The filter choice of the history screen, kept only while the screen is open. A station that
 * left the history is reset in the state, not only ignored: if it comes back later, the list
 * must not narrow itself again unnoticed.
 */
export function useHistoryFilters(stations: readonly StationOption[]) {
  const [chosen, setChosen] = useState<HistoryFilters>(NO_HISTORY_FILTERS);
  const filters = effectiveFilters(chosen, stations);
  // Adjusting state while rendering is the React way to derive state from changing props.
  if (filters !== chosen) setChosen(filters);
  return {
    filters,
    setStationKey: (stationKey: string) => setChosen({ ...filters, stationKey }),
    setPeriod: (period: HistoryPeriod) => setChosen({ ...filters, period }),
    resetFilters: () => setChosen(NO_HISTORY_FILTERS),
  };
}
