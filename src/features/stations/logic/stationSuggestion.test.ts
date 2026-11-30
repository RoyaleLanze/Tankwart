import type { Station } from "../types";
import { needsAppSettings, suggestionFromStations } from "./stationSuggestion";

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

describe("suggestionFromStations", () => {
  it("is none without stations", () => {
    expect(suggestionFromStations([], false)).toEqual({ kind: "none" });
  });

  it("is none if every station is beyond the radius or has an invalid distance", () => {
    const stations = [station("far", 2500), station("nan", Number.NaN), station("neg", -1)];
    expect(suggestionFromStations(stations, false)).toEqual({ kind: "none" });
  });

  it("returns the nearest station and passes the approximate flag on", () => {
    const stations = [station("b", 900), station("a", 300)];
    expect(suggestionFromStations(stations, true)).toEqual({
      kind: "found",
      station: stations[1],
      approximate: true,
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
