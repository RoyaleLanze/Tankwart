import type { Station } from "../types";
import {
  isPriceFresh,
  needsAppSettings,
  PRICE_FRESHNESS_MS,
  suggestionFromStations,
} from "./stationSuggestion";

const station = (id: string, distanceMeters: number): Station => ({
  id,
  name: id,
  brand: null,
  street: null,
  houseNumber: null,
  place: null,
  isOpen: true,
  distanceMeters,
  pricesTenthCents: { e5: 1799, e10: null, diesel: null },
});

const NOW = new Date("2026-12-03T10:00:00.000Z");
const list = (stations: Station[], fetchedAt = NOW) => ({ stations, fetchedAt });

describe("isPriceFresh", () => {
  const ago = (ms: number) => new Date(NOW.getTime() - ms);

  it("is true for a price fetched just now", () => {
    expect(isPriceFresh(NOW, NOW)).toBe(true);
  });

  it("is true exactly at the limit and false one millisecond later", () => {
    expect(isPriceFresh(ago(PRICE_FRESHNESS_MS), NOW)).toBe(true);
    expect(isPriceFresh(ago(PRICE_FRESHNESS_MS + 1), NOW)).toBe(false);
  });

  it("is false for an hour-old price", () => {
    expect(isPriceFresh(ago(60 * 60 * 1000), NOW)).toBe(false);
  });

  it("is fresh for a fetchedAt in the future (device clock behind, accepted)", () => {
    expect(isPriceFresh(ago(-60 * 1000), NOW)).toBe(true);
  });

  it("is stale for an invalid date", () => {
    expect(isPriceFresh(new Date(Number.NaN), NOW)).toBe(false);
  });
});

describe("suggestionFromStations", () => {
  it("is none without stations", () => {
    expect(suggestionFromStations(list([]), false)).toEqual({ kind: "none" });
  });

  it("is none if every station is beyond the radius or has an invalid distance", () => {
    const stations = [station("far", 2500), station("nan", Number.NaN), station("neg", -1)];
    expect(suggestionFromStations(list(stations), false)).toEqual({ kind: "none" });
  });

  it("returns the nearest station and passes the approximate flag on", () => {
    const stations = [station("b", 900), station("a", 300)];
    expect(suggestionFromStations(list(stations), true, NOW)).toEqual({
      kind: "found",
      station: stations[1],
      approximate: true,
      fetchedAt: NOW,
      isPriceFresh: true,
    });
  });

  it("keeps fetchedAt and marks an outdated price list", () => {
    const old = new Date(NOW.getTime() - PRICE_FRESHNESS_MS - 1);
    expect(suggestionFromStations(list([station("a", 300)], old), false, NOW)).toMatchObject({
      fetchedAt: old,
      isPriceFresh: false,
    });
  });
});

describe("needsAppSettings", () => {
  const denied = (canAskAgain: boolean) =>
    needsAppSettings({ kind: "location", problem: { kind: "denied", canAskAgain } });

  it("is true only for a permission that cannot be asked again", () => {
    expect(denied(false)).toBe(true);
    expect(denied(true)).toBe(false);
  });

  it("is false for other outcomes", () => {
    expect(needsAppSettings({ kind: "none" })).toBe(false);
    expect(needsAppSettings({ kind: "location", problem: { kind: "unavailable" } })).toBe(false);
  });
});
