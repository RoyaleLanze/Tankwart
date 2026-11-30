import type { StationList } from "../types";
import type { LocationResult } from "./locationResult";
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
    isRefreshing: false,
    location: LOCATED,
    highlight: null,
    fromPlace: false,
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
      highlight: null,
      fromPlace: false,
      refreshing: true,
      refreshFailed: false,
    });
    expect(toStationsView(input({ prices: failed }))).toEqual({
      kind: "list",
      list: failed.list,
      highlight: null,
      fromPlace: false,
      refreshing: false,
      refreshFailed: true,
    });
  });

  it("passes the highlight of the list through", () => {
    const highlight = { cheapestId: "s", savings: null };
    const prices = { isFetching: false, errorCode: null, list: listOf(3) };
    expect(toStationsView(input({ highlight, prices }))).toMatchObject({ kind: "list", highlight });
  });

  it("passes the place flag of the list through", () => {
    const prices = { isFetching: false, errorCode: null, list: listOf(3) };
    expect(toStationsView(input({ fromPlace: true, prices }))).toMatchObject({
      kind: "list",
      fromPlace: true,
    });
  });

  it("flags no failure for a list without error", () => {
    const prices = { isFetching: false, errorCode: null, list: listOf(3) };
    expect(toStationsView(input({ prices }))).toEqual({
      kind: "list",
      list: prices.list,
      highlight: null,
      fromPlace: false,
      refreshing: false,
      refreshFailed: false,
    });
  });

  it("hides the failure while a retry runs, the list shows as refreshing", () => {
    const prices = { isFetching: true, errorCode: "network" as const, list: listOf(3) };
    expect(toStationsView(input({ prices }))).toMatchObject({
      kind: "list",
      refreshing: true,
      refreshFailed: false,
    });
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
    expect(toStationsView(input({ location, prices }))).toMatchObject({
      kind: "list",
      list: prices.list,
    });
  });

  describe("pull-to-refresh", () => {
    const listPrices = { isFetching: false, errorCode: null, list: listOf(3) };

    it("keeps the list while the device is located again (the position is unknown then)", () => {
      const view = toStationsView(
        input({ isRefreshing: true, isLocating: true, location: undefined, prices: listPrices }),
      );
      expect(view).toEqual({
        kind: "list",
        list: listPrices.list,
        highlight: null,
        fromPlace: false,
        refreshing: true,
        refreshFailed: false,
      });
    });

    it("keeps an empty list as empty while locating again", () => {
      const prices = { ...listPrices, list: listOf(0) };
      const view = toStationsView(
        input({ isRefreshing: true, isLocating: true, location: undefined, prices }),
      );
      expect(view).toEqual({ kind: "empty" });
    });

    it("keeps the list refreshing while the prices of the new position load", () => {
      const prices = { ...listPrices, isFetching: true };
      expect(toStationsView(input({ isRefreshing: true, prices }))).toMatchObject({
        kind: "list",
        refreshing: true,
      });
    });

    it("hides an old failure while refreshing", () => {
      const prices = { ...listPrices, errorCode: "network" as const };
      expect(toStationsView(input({ isRefreshing: true, prices }))).toMatchObject({
        refreshing: true,
        refreshFailed: false,
      });
    });

    it("keeps the list with the banner if locating gave no fix (unavailable)", () => {
      const view = toStationsView(input({ location: { kind: "unavailable" }, prices: listPrices }));
      expect(view).toEqual({
        kind: "list",
        list: listPrices.list,
        highlight: null,
        fromPlace: false,
        refreshing: false,
        refreshFailed: true,
      });
    });

    it.each<[string, LocationResult]>([
      ["denied", { kind: "denied", canAskAgain: false }],
      ["permissionError", { kind: "permissionError" }],
    ])("shows the explanation, not the list, if locating gave %s", (_name, location) => {
      const view = toStationsView(input({ location, prices: listPrices }));
      expect(view).toMatchObject({ kind: "locationProblem", problem: location.kind });
    });

    it("shows the problem screen for unavailable if there is no list to keep", () => {
      const prices = { isFetching: false, errorCode: null, list: null };
      expect(toStationsView(input({ location: { kind: "unavailable" }, prices }))).toMatchObject({
        kind: "locationProblem",
        problem: "unavailable",
      });
    });

    it("shows locating without a list, also when a refresh is flagged", () => {
      const prices = { isFetching: false, errorCode: null, list: null };
      expect(
        toStationsView(
          input({ isRefreshing: true, isLocating: true, location: undefined, prices }),
        ),
      ).toEqual({ kind: "locating" });
    });

    it("keeps the previous list with the banner if the search of the new position failed", () => {
      // The hook passes the list from before the pull while the new position has none.
      const prices = { isFetching: false, errorCode: "rateLimited" as const, list: listOf(3) };
      expect(toStationsView(input({ isRefreshing: false, prices }))).toMatchObject({
        kind: "list",
        refreshing: false,
        refreshFailed: true,
      });
    });

    it("still shows the error if there is no list at all", () => {
      const prices = { isFetching: false, errorCode: "rateLimited" as const, list: null };
      expect(toStationsView(input({ prices }))).toEqual({ kind: "error", code: "rateLimited" });
    });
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
