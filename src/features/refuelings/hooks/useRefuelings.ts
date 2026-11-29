import { queryOptions, skipToken, useQuery, useQueryClient } from "@tanstack/react-query";

import { listRefuelings } from "../api/refuelingsApi";

/**
 * Cache key of one vehicle's refuelings (ADR 0008). Home, history and statistics all derive
 * from this one entry, so a change only has to update it.
 */
export function refuelingsKey(vehicleId: string | undefined) {
  return ["refuelings", vehicleId] as const;
}

/** The query of one vehicle's refuelings, for hooks that load several vehicles (useQueries). */
export function refuelingsQuery(vehicleId: string) {
  return queryOptions({
    queryKey: refuelingsKey(vehicleId),
    queryFn: () => listRefuelings(vehicleId),
  });
}

/**
 * Refuelings of a vehicle, newest first. Without a vehicleId the query stays `pending` with
 * `fetchStatus: "idle"` (skipToken), so screens must use `isLoading`/`fetchStatus` instead of
 * `isPending`, and `refetch()` is not allowed then.
 */
export function useRefuelings(vehicleId: string | undefined) {
  return useQuery(
    vehicleId
      ? refuelingsQuery(vehicleId)
      : { queryKey: refuelingsKey(vehicleId), queryFn: skipToken },
  );
}

/**
 * After a change the list is loaded again instead of edited in the cache: the server sorts it,
 * and after a sign-out during saving the cache is cleared, so there is nothing to refetch and
 * the next user never sees this vehicle's data. Returning the promise keeps the mutation
 * pending until the list is fresh, so a screen that goes back shows the new state.
 */
export function useInvalidateRefuelings(vehicleId: string) {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: refuelingsKey(vehicleId) });
}
