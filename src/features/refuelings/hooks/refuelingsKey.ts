import { queryOptions } from "@tanstack/react-query";

import { listRefuelings } from "../api/refuelingsApi";

/**
 * Cache key of one vehicle's refuelings (ADR 0008). Home, history and statistics all derive
 * from this one entry, so a change only has to update it. In its own file, so the mutations can
 * use it without importing useRefuelings, which reads the queue (no import cycle).
 */
export function refuelingsKey(vehicleId: string | undefined) {
  return ["refuelings", vehicleId] as const;
}

/**
 * The query of one vehicle's refuelings, for hooks that load several vehicles (useQueries) and
 * for the queue, which loads the list also when no screen shows it.
 */
export function refuelingsQuery(vehicleId: string) {
  return queryOptions({
    queryKey: refuelingsKey(vehicleId),
    queryFn: () => listRefuelings(vehicleId),
  });
}
