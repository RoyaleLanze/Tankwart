import type { Mutation } from "@tanstack/react-query";
import Storage from "expo-sqlite/kv-store";

import {
  clearPersistedCache,
  createPersistOptions,
  PERSISTED_CACHE_MAX_AGE_MS,
  PERSISTED_CACHE_VERSION,
  shouldPersistQuery,
} from "./queryPersister";

jest.mock("expo-sqlite/kv-store", () => ({
  __esModule: true,
  default: { getItem: jest.fn(), setItem: jest.fn(), removeItem: jest.fn() },
}));

const ROOTS = ["vehicles", "refuelings"];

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

describe("createPersistOptions", () => {
  it("never discards by age and uses the cache version as buster", () => {
    const options = createPersistOptions(ROOTS);
    expect(PERSISTED_CACHE_MAX_AGE_MS).toBe(Number.POSITIVE_INFINITY);
    expect(options.maxAge).toBe(PERSISTED_CACHE_MAX_AGE_MS);
    expect(options.buster).toBe(PERSISTED_CACHE_VERSION);
  });

  it("stores no mutations yet, not even paused ones", () => {
    const { dehydrateOptions } = createPersistOptions(ROOTS);
    const paused = { state: { isPaused: true } } as Mutation;
    expect(dehydrateOptions?.shouldDehydrateMutation?.(paused)).toBe(false);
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
