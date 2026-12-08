import type { Mutation } from "@tanstack/react-query";
import Storage from "expo-sqlite/kv-store";

import {
  clearPersistedCache,
  PERSISTED_CACHE_MAX_AGE_MS,
  PERSISTED_CACHE_VERSION,
  persistQueries,
  shouldPersistQuery,
} from "./queryPersister";
import { createQueryClient } from "./queryClient";

jest.mock("expo-sqlite/kv-store", () => ({
  __esModule: true,
  default: { getItem: jest.fn(), setItem: jest.fn(), removeItem: jest.fn() },
}));

const ROOTS = ["vehicles", "refuelings"];
const noMutations = () => false;

function query(queryKey: unknown[], data: unknown) {
  return { queryKey, state: { data } };
}

describe("shouldPersistQuery", () => {
  const shouldPersist = shouldPersistQuery(ROOTS);

  it("stores queries under a listed root that have data", () => {
    expect(shouldPersist(query(["vehicles"], []))).toBe(true);
    expect(shouldPersist(query(["refuelings", "vehicle-1"], [{ id: "r" }]))).toBe(true);
  });

  it("stores an empty result, which is data too", () => {
    expect(shouldPersist(query(["refuelings", "vehicle-1"], null))).toBe(true);
  });

  it("skips queries without data, e.g. still loading or failed on first load", () => {
    expect(shouldPersist(query(["refuelings", undefined], undefined))).toBe(false);
  });

  it("skips queries under other roots", () => {
    expect(shouldPersist(query(["stations", { lat: 1 }], []))).toBe(false);
    expect(shouldPersist(query(["receipt-url", "path"], "https://x"))).toBe(false);
  });
});

describe("persistQueries", () => {
  it("never discards by age and uses the cache version as buster", () => {
    const options = persistQueries(createQueryClient(), ROOTS, noMutations);
    expect(PERSISTED_CACHE_MAX_AGE_MS).toBe(Number.POSITIVE_INFINITY);
    expect(options.maxAge).toBe(PERSISTED_CACHE_MAX_AGE_MS);
    expect(options.buster).toBe(PERSISTED_CACHE_VERSION);
  });

  it("stores the mutations the caller chooses, not TanStack's default (all paused ones)", () => {
    const shouldPersistMutation = jest.fn(() => false);
    const { dehydrateOptions } = persistQueries(createQueryClient(), ROOTS, shouldPersistMutation);
    const paused = { state: { isPaused: true } } as Mutation;
    expect(dehydrateOptions?.shouldDehydrateMutation?.(paused)).toBe(false);
    expect(shouldPersistMutation).toHaveBeenCalledWith(paused);
  });

  describe("garbage collection", () => {
    const AN_HOUR_MS = 60 * 60 * 1000;

    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it("keeps unused stored queries in memory, so they stay stored", () => {
      const queryClient = createQueryClient();
      persistQueries(queryClient, ROOTS, noMutations);
      queryClient.setQueryData(["refuelings", "other-vehicle"], []);
      jest.advanceTimersByTime(AN_HOUR_MS);
      expect(queryClient.getQueryData(["refuelings", "other-vehicle"])).toEqual([]);
    });

    it("still removes unused queries that are not stored", () => {
      const queryClient = createQueryClient();
      persistQueries(queryClient, ROOTS, noMutations);
      queryClient.setQueryData(["stations", "search"], []);
      jest.advanceTimersByTime(AN_HOUR_MS);
      expect(queryClient.getQueryData(["stations", "search"])).toBeUndefined();
    });
  });
});

describe("clearPersistedCache", () => {
  const removeItem = jest.mocked(Storage.removeItem);

  it("removes the stored cache", async () => {
    await clearPersistedCache();
    expect(removeItem).toHaveBeenCalledWith("tankwart.queryCache");
  });

  it("does not throw when the storage fails", async () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => undefined);
    removeItem.mockRejectedValueOnce(new Error("disk full"));
    await expect(clearPersistedCache()).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});
