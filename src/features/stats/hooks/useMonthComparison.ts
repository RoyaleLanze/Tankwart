import { useMemo, useState } from "react";

import { useRefuelings } from "@/features/refuelings/hooks/useRefuelings";
import type { Vehicle } from "@/features/vehicles/types";
import { todayIsoDate } from "@/lib/today";

import { compareMonths, defaultMonths } from "../logic/monthComparison";
import { isLatestMonth, shiftMonth } from "../logic/monthSelection";

/** Which of the two compared months a control changes. */
export type MonthRole = "base" | "current";

/**
 * The month comparison of a vehicle (M13), derived from the cached refueling list like the home
 * overview. The two chosen months are screen state; they start with last month and this month.
 * `comparison` is undefined until the list is loaded; `isEmpty` means "no refuelings at all".
 */
export function useMonthComparison(vehicle: Vehicle) {
  const refuelings = useRefuelings(vehicle.id);
  const list = refuelings.data;
  const today = todayIsoDate();
  const [months, setMonths] = useState(() => defaultMonths(today));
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
      setMonths((chosen) => ({ ...chosen, [role]: shiftMonth(chosen[role], offset, today) })),
    isEmpty: list?.length === 0,
    isError: refuelings.isError,
    isFetching: refuelings.isFetching,
    refetch: refuelings.refetch,
  };
}
