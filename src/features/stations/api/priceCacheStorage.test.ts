import type { Station, StoredPrices } from "../types";
import {
  clearAllPriceCaches,
  loadPriceCache,
  PRICE_CACHE_KEY_PREFIX,
  PRICE_CACHE_VERSION,
  savePriceCache,
} from "./priceCacheStorage";

const station: Station = {
  id: "s1",
  name: "Aral",
  brand: "ARAL",
  street: "Hauptstraße",
  houseNumber: null,
  place: "Dortmund",
  isOpen: true,
  distanceMeters: 1234,
  pricesTenthCents: { e5: 1799, e10: 1749, diesel: null },
};
const stored: StoredPrices = {
  list: { stations: [station], fetchedAt: new Date("2026-11-28T08:52:00.000Z") },
  origin: { placeLabel: null, radiusKm: 5 },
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
const KEY = `${PRICE_CACHE_KEY_PREFIX}u1`;
const envelope = (overrides: object) =>
  JSON.stringify({
    version: PRICE_CACHE_VERSION,
    origin: { placeLabel: null, radiusKm: 5 },
    list: { stations: [], fetchedAt: "2026-11-28T08:52:00.000Z" },
    ...overrides,
  });

let warn: jest.SpyInstance;
beforeEach(() => {
  store.clear();
  jest.clearAllMocks();
  warn = jest.spyOn(console, "warn").mockImplementation(() => {});
  Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true });
});
afterEach(() => warn.mockRestore());

describe("priceCacheStorage", () => {
  it.each([
    ["the device", { placeLabel: null, radiusKm: 5 }],
    ["a place", { placeLabel: "Dortmund", radiusKm: 25 }],
  ] as const)("gives back what was saved for %s", (_name, origin) => {
    savePriceCache("u1", { ...stored, origin });
    expect(loadPriceCache("u1")).toEqual({ ...stored, origin });
  });

  it("keeps one entry per user", () => {
    savePriceCache("u1", stored);
    expect(loadPriceCache("u2")).toBeNull();
  });

  it.each([
    ["nothing stored", null],
    ["broken JSON", "{not json"],
    ["not an object", "42"],
    ["another version", envelope({ version: PRICE_CACHE_VERSION + 1 })],
    ["an unknown radius", envelope({ origin: { placeLabel: null, radiusKm: 7 } })],
    ["a list of the wrong shape", envelope({ list: { stations: "x" } })],
    ["a list without time", envelope({ list: { stations: [] } })],
    ["an empty list", envelope({})],
  ])("gives null for %s", (_name, raw) => {
    if (raw !== null) store.set(KEY, raw);
    expect(loadPriceCache("u1")).toBeNull();
  });

  it("skips a damaged station and keeps the others", () => {
    savePriceCache("u1", stored);
    const wire = JSON.parse(store.get(KEY) ?? "");
    wire.list.stations.push({ id: 5 });
    store.set(KEY, JSON.stringify(wire));
    expect(loadPriceCache("u1")?.list.stations).toEqual([station]);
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
    store.set("refueling-draft:u1:v1", "{}");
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
