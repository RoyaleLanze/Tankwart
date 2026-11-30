import { serializePriceCache, type StoredPrices } from "../logic/priceCache";
import {
  clearAllPriceCaches,
  loadPriceCache,
  PRICE_CACHE_KEY_PREFIX,
  savePriceCache,
} from "./priceCacheStorage";

const stored: StoredPrices = {
  list: {
    stations: [
      {
        id: "s1",
        name: "Aral",
        brand: null,
        street: null,
        houseNumber: null,
        place: null,
        isOpen: true,
        distanceMeters: 500,
        pricesTenthCents: { e5: null, e10: 1749, diesel: null },
      },
    ],
    fetchedAt: new Date("2026-11-28T08:52:00.000Z"),
  },
  origin: { kind: "device" },
};

const store = new Map<string, string>();
const storage = {
  getItem: jest.fn((key: string) => store.get(key) ?? null),
  setItem: jest.fn((key: string, value: string) => void store.set(key, value)),
  removeItem: jest.fn((key: string) => void store.delete(key)),
  get length() {
    return store.size;
  },
  key: jest.fn((index: number) => [...store.keys()][index] ?? null),
};
const fail = () => {
  throw new Error("broken");
};

let warn: jest.SpyInstance;
beforeEach(() => {
  store.clear();
  jest.clearAllMocks();
  warn = jest.spyOn(console, "warn").mockImplementation(() => {});
  Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true });
});
afterEach(() => warn.mockRestore());

describe("priceCacheStorage", () => {
  it("loads what was saved", () => {
    savePriceCache("u1", stored);
    expect(loadPriceCache("u1")).toEqual(stored);
  });

  it("keeps one entry per user", () => {
    savePriceCache("u1", stored);
    expect(loadPriceCache("u2")).toBeNull();
  });

  it("gives null for nothing stored", () => {
    expect(loadPriceCache("u1")).toBeNull();
  });

  it("gives null for broken JSON and for the wrong schema", () => {
    store.set(`${PRICE_CACHE_KEY_PREFIX}u1`, "{broken");
    expect(loadPriceCache("u1")).toBeNull();
    store.set(`${PRICE_CACHE_KEY_PREFIX}u1`, JSON.stringify({ version: 1, foo: "bar" }));
    expect(loadPriceCache("u1")).toBeNull();
  });

  it("overwrites the entry of the user with the newer list", () => {
    savePriceCache("u1", stored);
    const newer = { ...stored, origin: { kind: "place", label: "Hamm" } } as const;
    savePriceCache("u1", newer);
    expect(loadPriceCache("u1")?.origin).toEqual(newer.origin);
  });

  it("does not throw when reading or writing fails", () => {
    storage.getItem.mockImplementationOnce(fail);
    expect(loadPriceCache("u1")).toBeNull();
    storage.setItem.mockImplementationOnce(fail);
    expect(() => savePriceCache("u1", stored)).not.toThrow();
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it("clears the prices of all users and nothing else", () => {
    savePriceCache("u1", stored);
    savePriceCache("u2", stored);
    store.set("refueling-draft:u1:v1", serializePriceCache(stored));
    clearAllPriceCaches();
    expect([...store.keys()]).toEqual(["refueling-draft:u1:v1"]);
  });

  it("does not throw when clearing fails", () => {
    storage.key.mockImplementationOnce(fail);
    savePriceCache("u1", stored);
    expect(() => clearAllPriceCaches()).not.toThrow();
    expect(warn).toHaveBeenCalled();
  });
});
