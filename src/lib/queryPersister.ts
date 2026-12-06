import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import type { Mutation, QueryClient, QueryKey } from "@tanstack/react-query";
import type { PersistQueryClientProviderProps } from "@tanstack/react-query-persist-client";
import Storage from "expo-sqlite/kv-store";

// Keeps part of the query cache on the device, so the app shows the last data after a restart
// without network (ADR 0023). Stored in the same SQLite database as localStorage (ADR 0010), but
// through the asynchronous API: the whole cache is written as one string, and the synchronous
// API would block the JS thread meanwhile.

const PERSISTED_CACHE_KEY = "tankwart.queryCache";

/**
 * Raise only when the shape of a stored query changes (e.g. the Refueling type). A different
 * value discards everything stored, later also refuelings that wait to be sent. So it is not
 * the app version.
 */
export const PERSISTED_CACHE_VERSION = "1";

/**
 * The stored cache is never discarded by age as a whole. TanStack's default of 24 h would drop
 * waiting refuelings if the app is not opened for two days. Old lists are replaced by the next
 * fetch with network. The stored queries also stay in memory (gcTime, see persistQueries):
 * otherwise one unused for 5 minutes, e.g. the list of another vehicle, would be removed from
 * memory and with the next save from the device too.
 */
export const PERSISTED_CACHE_MAX_AGE_MS = Number.POSITIVE_INFINITY;

const persister = createAsyncStoragePersister({ storage: Storage, key: PERSISTED_CACHE_KEY });

type PersistOptions = PersistQueryClientProviderProps["persistOptions"];

/**
 * Stores a query if its key starts with one of `roots` and it has data. A failed refetch keeps
 * the old data, so it is stored too: otherwise going offline would delete the stored list.
 */
export function shouldPersistQuery(roots: readonly string[]) {
  return (query: { queryKey: QueryKey; state: { data: unknown } }): boolean =>
    query.state.data !== undefined && roots.includes(String(query.queryKey[0]));
}

/**
 * Sets up storing the queries under `roots` and returns the options for
 * PersistQueryClientProvider. Everything else (prices, stations, photo links) is loaded fresh
 * and garbage collected as before. Must run before the provider restores the cache, so the
 * restored queries get the gcTime too. Mutations are stored if `shouldPersistMutation` says so
 * (refuelings waiting to be sent); the feature decides, it knows its keys.
 */
export function persistQueries(
  queryClient: QueryClient,
  roots: readonly string[],
  shouldPersistMutation: (mutation: Mutation) => boolean,
): PersistOptions {
  for (const root of roots) {
    queryClient.setQueryDefaults([root], { gcTime: PERSISTED_CACHE_MAX_AGE_MS });
  }
  return {
    persister,
    buster: PERSISTED_CACHE_VERSION,
    maxAge: PERSISTED_CACHE_MAX_AGE_MS,
    dehydrateOptions: {
      shouldDehydrateQuery: shouldPersistQuery(roots),
      shouldDehydrateMutation: shouldPersistMutation,
    },
  };
}

/** Deletes the stored cache, e.g. when signing out. Best effort, like the other cleanups. */
export async function clearPersistedCache(): Promise<void> {
  try {
    await persister.removeClient();
  } catch (error) {
    console.warn("Stored query cache could not be cleared", error);
  }
}
