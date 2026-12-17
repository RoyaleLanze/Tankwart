import type { SearchOrigin, StationList } from "../types";
import type { LocationResult } from "./locationResult";
import {
  DEFAULT_FUEL_TYPE,
  DEFAULT_SEARCH_OPTIONS,
  showsRefreshFailure,
  shownFailure,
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

/** The empty view for a list without stations (fetched at `new Date(0)`). */
function emptyView(refresh: { refreshing?: boolean; refreshFailed?: boolean } = {}): StationsView {
  return {
    kind: "empty",
    fetchedAt: new Date(0),
    refreshing: false,
    refreshFailed: false,
    ...refresh,
  };
}

function input(overrides: Partial<StationsViewInput> = {}): StationsViewInput {
  return {
    isLocating: false,
    isRefreshing: false,
    location: LOCATED,
    highlight: null,
    fromPlace: false,
    failureShown: null,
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
    expect(toStationsView(input({ prices }))).toEqual(emptyView());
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
      failureCode: "network",
    });
  });

  it("passes the highlight of the list through", () => {
    const highlight = { cheapestId: "s", detour: "unknown" as const, savings: null };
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

  it("is empty for an empty list while it is fetched again", () => {
    const prices = { isFetching: true, errorCode: null, list: listOf(0) };
    expect(toStationsView(input({ prices }))).toEqual(emptyView({ refreshing: true }));
  });

  describe("failure banner (M15)", () => {
    const failed = { isFetching: false, errorCode: "network" as const };

    it.each([
      ["list", 3, "list"],
      ["empty list", 0, "empty"],
    ])("carries the error code of the failed refresh of the %s", (_name, count, kind) => {
      const prices = { isFetching: false, errorCode: "unauthorized" as const, list: listOf(count) };
      expect(toStationsView(input({ prices }))).toMatchObject({
        kind,
        refreshFailed: true,
        failureCode: "unauthorized",
      });
    });

    it("has no error code without a failed refresh", () => {
      const prices = { isFetching: false, errorCode: null, list: listOf(3) };
      expect(toStationsView(input({ prices }))).not.toHaveProperty(
        "failureCode",
        expect.anything(),
      );
    });

    // The retry of a query without data: TanStack has dropped the error, only `failureShown` knows.
    const retryWithoutError = { isFetching: true, errorCode: null };

    it.each([
      ["list", 3, { kind: "list" }],
      ["empty list", 0, { kind: "empty" }],
    ])(
      "shows the first failure of the %s, a left-over flag does not matter at rest",
      (_n, count, expected) => {
        const prices = { ...failed, list: listOf(count) };
        for (const failureShown of [null, "network" as const]) {
          expect(toStationsView(input({ failureShown, prices }))).toMatchObject({
            ...expected,
            refreshing: false,
            refreshFailed: true,
          });
        }
      },
    );

    it.each([
      ["list", 3, { kind: "list" }],
      ["empty list", 0, { kind: "empty" }],
    ])("keeps the banner of the %s while the retry runs", (_name, count, expected) => {
      const withError = { ...failed, isFetching: true, list: listOf(count) };
      const withoutError = { ...retryWithoutError, list: listOf(count) };
      for (const prices of [withError, withoutError]) {
        expect(toStationsView(input({ failureShown: "network" as const, prices }))).toMatchObject({
          ...expected,
          refreshing: true,
          refreshFailed: true,
        });
      }
    });

    it("removes the banner once the retry succeeded, a left-over flag does not matter", () => {
      const prices = { isFetching: false, errorCode: null, list: listOf(3) };
      expect(toStationsView(input({ failureShown: "network" as const, prices }))).toMatchObject({
        refreshing: false,
        refreshFailed: false,
      });
    });

    it("keeps the banner while a refresh locates, the list stays", () => {
      const prices = { isFetching: false, errorCode: null, list: listOf(3) };
      const view = toStationsView(
        input({
          isRefreshing: true,
          isLocating: true,
          location: undefined,
          failureShown: "network" as const,
          prices,
        }),
      );
      expect(view).toMatchObject({ kind: "list", refreshing: true, refreshFailed: true });
    });

    it("keeps the error code of the shown failure while a pull runs, the query has none then", () => {
      const prices = { isFetching: false, errorCode: null, list: listOf(3) };
      const view = toStationsView(
        input({ isRefreshing: true, failureShown: "unauthorized" as const, prices }),
      );
      expect(view).toMatchObject({
        kind: "list",
        refreshFailed: true,
        failureCode: "unauthorized",
      });
    });

    it("keeps the error code if locating gave no fix, the list stays", () => {
      const prices = { isFetching: false, errorCode: null, list: listOf(3) };
      const location: LocationResult = { kind: "unavailable" };
      const view = toStationsView(
        input({ location, failureShown: "unauthorized" as const, prices }),
      );
      expect(view).toMatchObject({ kind: "list", failureCode: "unauthorized" });
    });

    it("shows no banner for a pull without an earlier failure", () => {
      // The error of an older request for the same position must not leak into the pull.
      const prices = { ...failed, isFetching: true, list: listOf(3) };
      expect(toStationsView(input({ isRefreshing: true, prices }))).toMatchObject({
        refreshing: true,
        refreshFailed: false,
      });
    });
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
      expect(view).toEqual(emptyView({ refreshing: true }));
    });

    it("keeps the list refreshing while the prices of the new position load", () => {
      const prices = { ...listPrices, isFetching: true };
      expect(toStationsView(input({ isRefreshing: true, prices }))).toMatchObject({
        kind: "list",
        refreshing: true,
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

    it("shows the banner over an empty list if locating gave no fix (unavailable)", () => {
      const prices = { isFetching: false, errorCode: null, list: listOf(0) };
      expect(toStationsView(input({ location: { kind: "unavailable" }, prices }))).toEqual(
        emptyView({ refreshFailed: true }),
      );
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

    describe("on the stored list (no list, failure shown)", () => {
      const noList = { isFetching: false, errorCode: null, list: null };
      const pull = { isRefreshing: true, failureShown: "network" as const, prices: noList };

      it("is loading, not locating, so that the stored list can stay", () => {
        const view = toStationsView(input({ ...pull, isLocating: true, location: undefined }));
        expect(view).toEqual({ kind: "loading" });
      });

      it("stays loading while the prices of the new position load", () => {
        const prices = { ...noList, isFetching: true };
        expect(toStationsView(input({ ...pull, prices }))).toEqual({ kind: "loading" });
      });

      it("still shows the explanation when locating is denied", () => {
        const location: LocationResult = { kind: "denied", canAskAgain: false };
        expect(toStationsView(input({ ...pull, location }))).toMatchObject({
          kind: "locationProblem",
          problem: "denied",
        });
      });

      it.each<LocationResult>([
        { kind: "denied", canAskAgain: false },
        { kind: "permissionError" },
        { kind: "unavailable" },
      ])("shows the problem screen when locating gives %j", (location) => {
        expect(toStationsView(input({ ...pull, location }))).toMatchObject({
          kind: "locationProblem",
          problem: location.kind,
        });
      });

      it("shows locating when no failure was on screen at the start", () => {
        const view = toStationsView(
          input({ ...pull, failureShown: null, isLocating: true, location: undefined }),
        );
        expect(view).toEqual({ kind: "locating" });
      });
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

describe("showsRefreshFailure", () => {
  const list = listOf(3);
  const flags = { highlight: null, fromPlace: false, refreshing: false };
  const origin: SearchOrigin = { placeLabel: null, radiusKm: 5 };
  it.each<[string, StationsView, boolean]>([
    ["list with the banner", { kind: "list", list, ...flags, refreshFailed: true }, true],
    ["list without the banner", { kind: "list", list, ...flags, refreshFailed: false }, false],
    ["empty with the banner", emptyView({ refreshFailed: true }), true],
    ["empty without the banner", emptyView(), false],
    ["stored list", { kind: "storedList", list, origin, refreshing: false }, true],
    ["loading", { kind: "loading" }, false],
    ["error", { kind: "error", code: "network" }, false],
  ])("%s", (_name, view, expected) => {
    expect(showsRefreshFailure(view)).toBe(expected);
  });
});

describe("shownFailure", () => {
  it("is null without a failure banner", () => {
    expect(shownFailure({ kind: "loading" })).toBeNull();
  });

  it("is the code of the failed refresh, or unknown if the view has none", () => {
    const base = { fetchedAt: new Date(), refreshing: false, refreshFailed: true };
    expect(shownFailure({ kind: "empty", ...base, failureCode: "unauthorized" })).toBe(
      "unauthorized",
    );
    expect(shownFailure({ kind: "empty", ...base })).toBe("unknown");
  });
});
