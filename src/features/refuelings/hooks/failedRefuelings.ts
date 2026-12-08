import { type Mutation, type QueryClient, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { useUserId } from "@/features/auth/hooks/sessionContext";

import type { CreateRefuelingVariables } from "./createRefuelingMutation";
import { queuedWithId, useQueueRefueling } from "./queueRefuelingMutation";

// What the user does with a refueling whose send failed (ADR 0023, point 7). Removing the
// mutation from the cache is all it takes: the persister follows every change of the cache.

function failedWithId(queryClient: QueryClient, id: string): Mutation[] {
  return queuedWithId(queryClient, id).filter((mutation) => mutation.state.status === "error");
}

/** Only failed ones: a waiting one with the same id (just corrected or resent) stays. */
function removeFailed(queryClient: QueryClient, id: string): void {
  const cache = queryClient.getMutationCache();
  failedWithId(queryClient, id).forEach((mutation) => cache.remove(mutation));
}

/** Only useQueueRefueling writes under the queue key, always with these variables. */
function variablesOf(mutation: Mutation | undefined): CreateRefuelingVariables | undefined {
  return mutation?.state.variables as CreateRefuelingVariables | undefined;
}

/**
 * The values of the signed-in user's failed refueling with this id, read once when the
 * correction form opens: saving removes the failed one, and the form must not turn into "not
 * found" before it closes. Undefined if there is none (discarded, sent, another user's).
 */
export function useFailedRefuelingValues(id: string): CreateRefuelingVariables | undefined {
  const queryClient = useQueryClient();
  const userId = useUserId();
  const [values] = useState(() => {
    const variables = variablesOf(failedWithId(queryClient, id)[0]);
    return variables?.userId === userId ? variables : undefined;
  });
  return values;
}

/**
 * `discard(id)` drops a failed refueling. `resend(id)` hands the same values with the same id
 * to the queue again; that is safe, because a row that exists meanwhile is read back, not
 * inserted twice. Offline the new one waits like any queued refueling.
 */
export function useFailedRefuelingActions() {
  const queryClient = useQueryClient();
  const { mutate: queueRefueling } = useQueueRefueling();

  function resend(id: string) {
    const variables = variablesOf(failedWithId(queryClient, id)[0]);
    if (!variables) return;
    removeFailed(queryClient, id);
    queueRefueling(variables);
  }

  return { discard: (id: string) => removeFailed(queryClient, id), resend };
}
