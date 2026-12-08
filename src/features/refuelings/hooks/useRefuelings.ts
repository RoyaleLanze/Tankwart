import { queryOptions, skipToken, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";

import { useUserId } from "@/features/auth/hooks/sessionContext";

import { listRefuelings } from "../api/refuelingsApi";
import { mergePending } from "../logic/mergePending";
import type { Refueling } from "../types";
import { useQueuedRefuelings } from "./queueRefuelingMutation";
import { refuelingsKey } from "./refuelingsKey";

/** The query of one vehicle's refuelings, for hooks that load several vehicles (useQueries). */
export function refuelingsQuery(vehicleId: string) {
  return queryOptions({
    queryKey: refuelingsKey(vehicleId),
    queryFn: () => listRefuelings(vehicleId),
  });
}

/**
 * Refuelings of a vehicle, newest first, with the ones recorded offline that still wait or
 * failed (ADR 0023). Those are derived from the queue on every read, not copied into the cache:
 * a sent one leaves the queue and comes back with the reloaded list, so it is never there twice.
 * Only the signed-in user's own ones of this vehicle are merged in. Without a vehicleId the query
 * stays `pending` with `fetchStatus: "idle"` (skipToken), so screens must use
 * `isLoading`/`fetchStatus` instead of `isPending`, and `refetch()` is not allowed then.
 */
export function useRefuelings(vehicleId: string | undefined) {
  const userId = useUserId();
  const queued = useQueuedRefuelings();
  // A new select function makes TanStack run it again; it only changes with the queue.
  const select = useCallback(
    (server: Refueling[]) => mergePending(server, queued, { userId, vehicleId }),
    [queued, userId, vehicleId],
  );
  return useQuery({
    queryKey: refuelingsKey(vehicleId),
    queryFn: vehicleId ? () => listRefuelings(vehicleId) : skipToken,
    select,
  });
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
