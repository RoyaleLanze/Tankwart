import { QueryClient } from "@tanstack/react-query";

/**
 * Cache for all server data (ADR 0008), shared by every screen. No retries for queries:
 * supabase-js already retries a failed GET three times (1, 2 and 4 s). With TanStack's own
 * three retries on top, the error state took 35 s to appear when offline.
 *
 * `offlineFirst`: TanStack knows when the device is offline (onlineManager, ADR 0023). With its
 * default mode a request would then wait for the network instead of running, and a screen
 * without cached data would show neither loading nor an error (M15). This way every request
 * runs once and fails offline as before; only retries wait for the network.
 *
 * Mutations that must outlive their screen (saving a refueling, #107) are registered on the
 * client by the root layout with `setMutationDefaults`, so they are not tied to a component.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, networkMode: "offlineFirst" },
      mutations: { networkMode: "offlineFirst" },
    },
  });
}
