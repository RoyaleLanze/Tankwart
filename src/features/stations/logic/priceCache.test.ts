import type { Station } from "../types";
import {
  PRICE_CACHE_VERSION,
  parsePriceCache,
  serializePriceCache,
  type StoredPrices,
} from "./priceCache";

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
  origin: { kind: "device" },
};

describe("price cache", () => {
  it("gives back what was written", () => {
    expect(parsePriceCache(serializePriceCache(stored))).toEqual(stored);
  });

  it("keeps the place of a place search", () => {
    const place = { ...stored, origin: { kind: "place", label: "Dortmund" } } as const;
    expect(parsePriceCache(serializePriceCache(place))?.origin).toEqual(place.origin);
  });

  it("keeps an empty list", () => {
    const empty = { ...stored, list: { ...stored.list, stations: [] } };
    expect(parsePriceCache(serializePriceCache(empty))).toEqual(empty);
  });

  it("gives null for nothing stored", () => {
    expect(parsePriceCache(null)).toBeNull();
  });

  it.each([
    ["broken JSON", "{not json"],
    ["not an object", "42"],
    [
      "another version",
      JSON.stringify({ version: PRICE_CACHE_VERSION + 1, origin: { kind: "device" }, list: {} }),
    ],
    [
      "unknown origin",
      JSON.stringify({ version: PRICE_CACHE_VERSION, origin: { kind: "moon" }, list: {} }),
    ],
    [
      "place without label",
      JSON.stringify({ version: PRICE_CACHE_VERSION, origin: { kind: "place" }, list: {} }),
    ],
    [
      "list of the wrong shape",
      JSON.stringify({
        version: PRICE_CACHE_VERSION,
        origin: { kind: "device" },
        list: { stations: "x" },
      }),
    ],
    [
      "list without time",
      JSON.stringify({
        version: PRICE_CACHE_VERSION,
        origin: { kind: "device" },
        list: { stations: [] },
      }),
    ],
  ])("drops %s", (_name, raw) => {
    expect(parsePriceCache(raw)).toBeNull();
  });

  it("skips a damaged station and keeps the others", () => {
    const wire = JSON.parse(serializePriceCache(stored));
    wire.list.stations.push({ id: 5 });
    const parsed = parsePriceCache(JSON.stringify(wire));
    expect(parsed?.list.stations).toEqual([station]);
  });
});
