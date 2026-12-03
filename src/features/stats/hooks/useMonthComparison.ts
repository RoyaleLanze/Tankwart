import { useMemo, useState } from "react";

import { useRefuelings } from "@/features/refuelings/hooks/useRefuelings";
import type { Vehicle } from "@/features/vehicles/types";
import { useToday } from "@/lib/useToday";

import { compareMonths, defaultMonths } from "../logic/monthComparison";
import { isLatestMonth, shiftMonth } from "../logic/monthSelection";
import type { MonthKey } from "../logic/period";

/** Which of the two compared months a control changes. */
export type MonthRole = "base" | "current";

/**
 * The month comparison of a vehicle (M13), derived from the cached refueling list like the home
 * overview. The user's choice is screen state per month; a month the user has not moved follows
 * today (base: last month, current: this month), also after the app stays open over a month
 * change. A month that was moved stays where the user put it.
 * `comparison` is undefined until the list is loaded; `isEmpty` means "no refuelings at all".
 */
export function useMonthComparison(vehicle: Vehicle) {
  const refuelings = useRefuelings(vehicle.id);
  const list = refuelings.data;
  const today = useToday();
  const [chosen, setChosen] = useState<Partial<Record<MonthRole, MonthKey>>>({});
  const months = useMemo(() => {
    const defaults = defaultMonths(today);
    return { base: chosen.base ?? defaults.base, current: chosen.current ?? defaults.current };
  }, [chosen, today]);
  const comparison = useMemo(
    () => (list ? compareMonths(list, vehicle.initialOdometerKm, months) : undefined),
    [list, vehicle.initialOdometerKm, months],
  );
  return {
    months,
    comparison,
    canMoveLater: {
      base: !isLatestMonth(months.base, today),
      current: !isLatestMonth(months.current, today),
    },
    moveMonth: (role: MonthRole, offset: number) =>
      setChosen((previous) => ({
        ...previous,
        [role]: shiftMonth(previous[role] ?? defaultMonths(today)[role], offset, today),
      })),
    isEmpty: list?.length === 0,
    isError: refuelings.isError,
    isFetching: refuelings.isFetching,
    refetch: refuelings.refetch,
  };
}
