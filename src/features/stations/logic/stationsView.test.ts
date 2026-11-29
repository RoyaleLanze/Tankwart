import type { StationList } from "../types";
import type { LocationResult } from "./locationResult";
import type { PlaceProblem, SearchOutcome } from "./searchOrigin";
import {
  DEFAULT_FUEL_TYPE,
  DEFAULT_SEARCH_OPTIONS,
  toStationsView,
  type StationsView,
  type StationsViewInput,
} from "./stationsView";

const LOCATED: LocationResult = {
  kind: "located",
  position: { lat: 51.5136, lng: 7.4653 },
  approximate: false,
};

function listOf(count: number): StationList {
  const station = {
    id: "s",
    name: "Station",
    brand: null,
    street: null,
    houseNumber: null,
    place: null,
    isOpen: true,
    distanceMeters: 1000,
    pricesTenthCents: { e5: null, e10: 1749, diesel: null },
  };
  return { stations: Array.from({ length: count }, () => station), fetchedAt: new Date(0) };
}

function input(overrides: Partial<StationsViewInput> = {}): StationsViewInput {
  return {
    isLocating: false,
    isGeocoding: false,
    location: LOCATED,
    prices: { isFetching: false, errorCode: null, list: null },
    ...overrides,
  };
}

describe("toStationsView", () => {
  it("is idle before the first tap", () => {
    expect(toStationsView(input({ location: undefined }))).toEqual({ kind: "idle" });
  });

  it("shows locating while the device is located, also over an older result", () => {
    expect(toStationsView(input({ isLocating: true, location: undefined }))).toEqual({
      kind: "locating",
    });
    expect(toStationsView(input({ isLocating: true }))).toEqual({ kind: "locating" });
  });

  it.each<[string, LocationResult, StationsView]>([
    [
      "denied",
      { kind: "denied", canAskAgain: true },
      { kind: "locationProblem", problem: "denied", canAskAgain: true },
    ],
    [
      "unavailable",
      { kind: "unavailable" },
      { kind: "locationProblem", problem: "unavailable", canAskAgain: true },
    ],
    [
      "permissionError",
      { kind: "permissionError" },
      { kind: "locationProblem", problem: "permissionError", canAskAgain: true },
    ],
    ["located", LOCATED, { kind: "loading" }],
    ["located (approximate)", { ...LOCATED, approximate: true }, { kind: "loading" }],
  ])("maps the location %s to the expected view", (_name, location, expected) => {
    expect(toStationsView(input({ location }))).toEqual(expected);
  });

  it("carries canAskAgain false of a denied permission, so the screen can point to the settings", () => {
    const location: LocationResult = { kind: "denied", canAskAgain: false };
    expect(toStationsView(input({ location }))).toEqual({
      kind: "locationProblem",
      problem: "denied",
      canAskAgain: false,
    });
  });

  it("is loading while the prices are requested", () => {
    const prices = { isFetching: true, errorCode: null, list: null };
    expect(toStationsView(input({ prices }))).toEqual({ kind: "loading" });
  });

  it("is loading before the request has started", () => {
    expect(toStationsView(input())).toEqual({ kind: "loading" });
  });

  it("is loading during a retry, although the last request failed", () => {
    const prices = { isFetching: true, errorCode: "network" as const, list: null };
    expect(toStationsView(input({ prices }))).toEqual({ kind: "loading" });
  });

  it("carries the code of a failed request", () => {
    const prices = { isFetching: false, errorCode: "rateLimited" as const, list: null };
    expect(toStationsView(input({ prices }))).toEqual({ kind: "error", code: "rateLimited" });
  });

  it("is empty for a list without stations", () => {
    const prices = { isFetching: false, errorCode: null, list: listOf(0) };
    expect(toStationsView(input({ prices }))).toEqual({ kind: "empty" });
  });

  it("keeps the list while it is fetched again or a refetch failed", () => {
    const fetching = { isFetching: true, errorCode: null, list: listOf(3) };
    const failed = { isFetching: false, errorCode: "network" as const, list: listOf(3) };
    expect(toStationsView(input({ prices: fetching }))).toEqual({
      kind: "list",
      list: fetching.list,
    });
    expect(toStationsView(input({ prices: failed }))).toEqual({ kind: "list", list: failed.list });
  });

  it("is empty for an empty list while it is fetched again", () => {
    const prices = { isFetching: true, errorCode: null, list: listOf(0) };
    expect(toStationsView(input({ prices }))).toEqual({ kind: "empty" });
  });

  it("is empty for an empty list although a refetch failed", () => {
    const prices = { isFetching: false, errorCode: "network" as const, list: listOf(0) };
    expect(toStationsView(input({ prices }))).toEqual({ kind: "empty" });
  });

  it("shows locating over a denied permission that cannot be asked again", () => {
    const location: LocationResult = { kind: "denied", canAskAgain: false };
    expect(toStationsView(input({ isLocating: true, location }))).toEqual({ kind: "locating" });
  });

  it("shows locating over an existing list", () => {
    const prices = { isFetching: false, errorCode: null, list: listOf(3) };
    expect(toStationsView(input({ isLocating: true, prices }))).toEqual({ kind: "locating" });
  });

  it("goes on to the list for an approximate position", () => {
    const location: LocationResult = { ...LOCATED, approximate: true };
    const prices = { isFetching: false, errorCode: null, list: listOf(2) };
    expect(toStationsView(input({ location, prices }))).toEqual({
      kind: "list",
      list: prices.list,
    });
  });
  it("shows geocoding while a place is searched, also over an older result", () => {
    const prices = { isFetching: false, errorCode: null, list: listOf(3) };
    expect(toStationsView(input({ isGeocoding: true, prices }))).toEqual({ kind: "geocoding" });
  });

  it.each<PlaceProblem>(["notFound", "geocoderUnavailable"])(
    "stops at the place problem %s",
    (problem) => {
      expect(toStationsView(input({ location: { kind: problem } }))).toEqual({
        kind: "placeProblem",
        problem,
      });
    },
  );

  it("goes on to the prices for a found place", () => {
    const location: SearchOutcome = {
      kind: "found",
      position: LOCATED.position,
      label: "Dortmund",
    };
    const prices = { isFetching: false, errorCode: null, list: listOf(2) };
    expect(toStationsView(input({ location, prices }))).toEqual({
      kind: "list",
      list: prices.list,
    });
    expect(toStationsView(input({ location }))).toEqual({ kind: "loading" });
  });
});

describe("search defaults", () => {
  it("searches within 5 km, sorted by price", () => {
    expect(DEFAULT_SEARCH_OPTIONS).toEqual({ radiusKm: 5, sortOrder: "price" });
  });

  it("falls back to E10 without an active vehicle", () => {
    expect(DEFAULT_FUEL_TYPE).toBe("e10");
  });
});
