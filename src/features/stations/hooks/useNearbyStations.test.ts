import { useQueryClient } from "@tanstack/react-query";

import { useActiveVehicle } from "@/features/vehicles/hooks/useActiveVehicle";
import type { Vehicle } from "@/features/vehicles/types";

import { saveSavingsSettings } from "../api/savingsSettingsStorage";
import type { StationsError } from "../api/stationsApi";
import type { LocationResult } from "../logic/locationResult";
import type { FuelType, StationList, StoredPrices } from "../types";
import type { PlaceResult } from "../logic/placeSearch";
import { useCurrentPosition } from "./useCurrentPosition";
import { useNearbyStations as hookUnderTest } from "./useNearbyStations";
import { usePlaceSearch } from "./usePlaceSearch";
import { usePriceCache } from "./usePriceCache";
import { refetchStations, STATIONS_KEY, useStations } from "./useStations";

// Factory mocks: the hook is called without a renderer, so every hook it uses is replaced.
jest.mock("@/features/vehicles/hooks/useActiveVehicle", () => ({ useActiveVehicle: jest.fn() }));
jest.mock("./useCurrentPosition", () => ({ useCurrentPosition: jest.fn() }));
jest.mock("./usePlaceSearch", () => ({ usePlaceSearch: jest.fn() }));
jest.mock("./usePriceCache", () => ({ usePriceCache: jest.fn() }));
jest.mock("./useDetourConsumption", () => ({ useDetourConsumption: () => null }));
jest.mock("../api/savingsSettingsStorage", () => ({
  loadSavingsSettings: () => ({ tankSharePercent: 80, detourSetting: "on" }),
  saveSavingsSettings: jest.fn(),
}));
jest.mock("./useStations", () => ({
  STATIONS_KEY: ["stations"],
  refetchStations: jest.fn(),
  useStations: jest.fn(),
}));
jest.mock("@tanstack/react-query", () => ({ useQueryClient: jest.fn() }));
// The guard itself is tested with the hook (useUserRetry.test.ts); here retry only has to reach
// refetch, and a test can pretend that a user retry is running (`mockRetryRunning`).
let mockRetryRunning = false;
jest.mock("@/lib/useUserRetry", () => ({
  useUserRetry: (refetch: () => Promise<unknown>) => ({
    retry: () => void refetch(),
    retrying: false,
    isRunning: () => mockRetryRunning,
  }),
}));
// Outside a component useState cannot run: slots that survive between calls act like state does
// between renders (the names start with "mock" so that the hoisted factory may use them).
const mockSlots: unknown[] = [];
let mockSlotIndex = 0;
jest.mock("react", () => ({
  ...jest.requireActual("react"),
  useMemo: (create: () => unknown) => create(),
  useRef: (initial: unknown) => {
    const slot = mockSlotIndex++;
    if (!(slot in mockSlots)) mockSlots[slot] = { current: initial };
    return mockSlots[slot];
  },
  useState: (initial: unknown) => {
    const slot = mockSlotIndex++;
    if (!(slot in mockSlots)) mockSlots[slot] = typeof initial === "function" ? initial() : initial;
    return [
      mockSlots[slot],
      (value: unknown) => {
        mockSlots[slot] = value;
      },
    ];
  },
}));

const useActiveVehicleMock = jest.mocked(useActiveVehicle);
const useCurrentPositionMock = jest.mocked(useCurrentPosition);
const usePlaceSearchMock = jest.mocked(usePlaceSearch);
const usePriceCacheMock = jest.mocked(usePriceCache);
const useStationsMock = jest.mocked(useStations);
const refetchStationsMock = jest.mocked(refetchStations);
const useQueryClientMock = jest.mocked(useQueryClient);

const POSITION = { lat: 51.5136, lng: 7.4653 };
const LOCATED: LocationResult = { kind: "located", position: POSITION, approximate: false };
const LIST: StationList = {
  stations: [
    {
      id: "s",
      name: "Station",
      brand: null,
      street: null,
      houseNumber: null,
      place: null,
      isOpen: true,
      distanceMeters: 1000,
      pricesTenthCents: { e5: null, e10: 1749, diesel: null },
    },
  ],
  fetchedAt: new Date(0),
};

type Setup = {
  vehicle?: Pick<Vehicle, "fuelType"> & { id?: string; tankCapacityMl?: number };
  location?: LocationResult;
  /** What `locateAsync` resolves with (a refresh). */
  located?: LocationResult;
  isLocating?: boolean;
  /** The list stored on the device. */
  stored?: StoredPrices | null;
  prices?: { isFetching?: boolean; error?: StationsError | null; data?: StationList };
};

/** Arranges the mocked dependencies and calls the hook directly (no renderer in this project). */
function callHook({
  vehicle,
  location,
  located,
  isLocating = false,
  stored = null,
  prices = {},
}: Setup = {}) {
  mockRetryRunning = false;
  const calls: string[] = [];
  const removeQueries = jest.fn(() => calls.push("removeQueries"));
  const locate = jest.fn(() => calls.push("locate"));
  const locateAsync = jest.fn(() => Promise.resolve(located));
  const refetch = jest.fn(() => Promise.resolve());
  useQueryClientMock.mockReturnValue({ removeQueries } as never);
  useActiveVehicleMock.mockReturnValue(vehicle && ({ id: "v1", ...vehicle } as Vehicle));
  useCurrentPositionMock.mockReturnValue({
    locate,
    locateAsync,
    isLocating,
    result: location,
  } as never);
  usePriceCacheMock.mockReturnValue(stored);
  useStationsMock.mockReturnValue({
    isFetching: prices.isFetching ?? false,
    error: prices.error ?? null,
    data: prices.data,
    refetch,
  } as never);
  // The place field is its own hook: the test only needs the callback it was given and `reset`.
  const resetField = jest.fn();
  let choosePlace: (place: PlaceResult) => void = () => undefined;
  usePlaceSearchMock.mockImplementation((onChosen) => {
    choosePlace = onChosen;
    return { query: "", problem: null, choices: null, reset: resetField } as never;
  });
  const render = () => {
    mockSlotIndex = 0;
    return hookUnderTest();
  };
  return {
    hook: render(),
    render,
    removeQueries,
    locate,
    locateAsync,
    refetch,
    calls,
    resetField,
    choosePlace: (place: PlaceResult) => choosePlace(place),
  };
}

/** The arguments of the latest useStations call. */
function lastStationsCall() {
  const [search, order] = useStationsMock.mock.calls[useStationsMock.mock.calls.length - 1];
  return { search, order };
}

describe("useNearbyStations", () => {
  afterEach(() => {
    jest.resetAllMocks();
    mockSlots.length = 0;
  });

  describe("stored prices (M15)", () => {
    const stored: StoredPrices = { list: LIST, origin: { placeLabel: null, radiusKm: 5 } };
    const failed = { error: { code: "network" } as StationsError };

    it("shows the stored list when the search failed", () => {
      const { hook } = callHook({ location: LOCATED, prices: failed, stored });
      expect(hook.view).toMatchObject({
        kind: "storedList",
        origin: { placeLabel: null, radiusKm: 5 },
        refreshing: false,
      });
    });

    describe("retry of the stored list", () => {
      const pricesOf = (overrides: object) =>
        useStationsMock.mockReturnValue({
          isFetching: false,
          error: null,
          data: undefined,
          refetch: jest.fn(),
          ...overrides,
        } as never);
      // Like the real hook: the stored list is only read when the caller says the search failed.
      const readsOnlyWhenFailed = (list: StoredPrices | null) =>
        usePriceCacheMock.mockImplementation((_fresh, _origin, failed) => (failed ? list : null));

      /** The 3rd argument ("the search failed") of the latest usePriceCache call. */
      const lastFailedFlag = () => usePriceCacheMock.mock.calls.at(-1)?.[2];
      const errorOf = (code: StationsError["code"]) => ({ error: { code } as StationsError });

      it("keeps the stored list with refreshing while the query has no error, then the fresh list", () => {
        const { hook, render } = callHook({ location: LOCATED, prices: failed, stored });
        readsOnlyWhenFailed(stored);
        hook.retry();
        // TanStack resets the error of a query without data when it is fetched again.
        pricesOf({ isFetching: true });
        expect(render().view).toMatchObject({ kind: "storedList", refreshing: true });
        expect(lastFailedFlag()).toBe(true);

        pricesOf({ data: LIST });
        expect(render().view).toMatchObject({
          kind: "list",
          refreshing: false,
          refreshFailed: false,
        });
      });

      it("shows the loading screen for a search without data after a successful retry", () => {
        const { hook, render } = callHook({ location: LOCATED, prices: failed, stored });
        readsOnlyWhenFailed(stored);
        hook.retry();
        pricesOf({ isFetching: true });
        render();
        pricesOf({ data: LIST });
        render();

        // E.g. another position: a new query without data must not bring the old list back.
        pricesOf({ isFetching: true });
        expect(render().view).toEqual({ kind: "loading" });
      });

      it("keeps the stored list and its banner when the retry fails", () => {
        const { hook, render } = callHook({ location: LOCATED, prices: failed, stored });
        readsOnlyWhenFailed(stored);
        hook.retry();
        pricesOf({ isFetching: true });
        render();

        pricesOf({ error: failed.error });
        expect(render().view).toMatchObject({ kind: "storedList", refreshing: false });
      });

      it("starts only one request when the stored list is retried twice", () => {
        const { hook, refetch } = callHook({ location: LOCATED, prices: failed, stored });
        hook.retry();
        mockRetryRunning = true; // the first retry is still running
        hook.retry();

        expect(refetch).toHaveBeenCalledTimes(1);
      });

      it("keeps the stored list when the retry fails with another code that has one", () => {
        const { hook, render } = callHook({ location: LOCATED, prices: failed, stored });
        readsOnlyWhenFailed(stored);
        hook.retry();
        pricesOf({ isFetching: true });
        render();

        pricesOf(errorOf("rateLimited"));
        expect(render().view).toMatchObject({ kind: "storedList", refreshing: false });
      });

      it("shows the new error when the retry fails with a code without a stored list", () => {
        const { hook, render } = callHook({ location: LOCATED, prices: failed, stored });
        readsOnlyWhenFailed(stored);
        hook.retry();
        pricesOf({ isFetching: true });
        render();

        pricesOf(errorOf("unauthorized"));
        expect(render().view).toEqual({ kind: "error", code: "unauthorized" });
      });

      it("loads on the loading screen when the first error has no stored list", () => {
        const { hook, render } = callHook({
          location: LOCATED,
          prices: errorOf("unauthorized"),
          stored,
        });
        readsOnlyWhenFailed(stored);
        expect(hook.view).toEqual({ kind: "error", code: "unauthorized" });
        hook.retry();
        pricesOf({ isFetching: true });
        expect(render().view).toEqual({ kind: "loading" });
        expect(lastFailedFlag()).toBe(false);
      });

      it.each<[string, (h: ReturnType<typeof callHook>) => void]>([
        ["a new radius", (h) => h.render().setRadiusKm(10)],
        ["another place", (h) => h.choosePlace({ label: "Ulm", lat: 48.4, lng: 9.99 })],
      ])("forgets the shown failure when the user starts %s", (_name, act) => {
        const h = callHook({ location: LOCATED, prices: failed, stored });
        readsOnlyWhenFailed(stored);
        h.hook.retry();
        pricesOf({ isFetching: true });
        h.render();

        act(h);
        expect(h.render().view).toEqual({ kind: "loading" });
        expect(lastFailedFlag()).toBe(false);
      });

      it("still shows the loading screen for a search that never failed", () => {
        const { render } = callHook({ location: LOCATED, prices: { isFetching: true } });
        readsOnlyWhenFailed(stored);
        expect(render().view).toEqual({ kind: "loading" });
        expect(lastFailedFlag()).toBe(false);
      });

      it("shows the loading screen when a failed search has no stored list", () => {
        const { hook, render } = callHook({ location: LOCATED, prices: failed });
        readsOnlyWhenFailed(null);
        expect(hook.view).toMatchObject({ kind: "error" });
        hook.retry();
        pricesOf({ isFetching: true });
        expect(render().view).toEqual({ kind: "loading" });
      });
    });
  });

  describe("pull on a normal list never shows the stored list (M9)", () => {
    const stored: StoredPrices = { list: LIST, origin: { placeLabel: null, radiusKm: 5 } };
    // Like the real hook: the stored list is only read when the caller says the search failed.
    const mockStoredCache = () =>
      usePriceCacheMock.mockImplementation((_fresh, _origin, failed) => (failed ? stored : null));

    it("keeps the list with a banner when locating gives no fix (unavailable)", async () => {
      const { hook, render } = callHook({ location: LOCATED, prices: { data: LIST }, stored });
      mockStoredCache();
      await hook.refresh();
      useCurrentPositionMock.mockReturnValue({
        locate: jest.fn(),
        locateAsync: jest.fn(),
        isLocating: false,
        result: { kind: "unavailable" },
      } as never);
      expect(render().view).toMatchObject({ kind: "list", refreshFailed: true });
    });

    it("does not read the stored list while a search that never failed loads", () => {
      const { render } = callHook({ location: LOCATED, prices: { isFetching: true }, stored });
      mockStoredCache();
      expect(render().view).toEqual({ kind: "loading" });
    });
  });

  describe("pull on the stored list (M9, M15)", () => {
    const stored: StoredPrices = { list: LIST, origin: { placeLabel: null, radiusKm: 5 } };
    const failed = { error: { code: "network" } as StationsError };
    const MOVED: LocationResult = {
      kind: "located",
      position: { lat: 52.5, lng: 13.4 },
      approximate: false,
    };
    const pricesOf = (overrides: object) =>
      useStationsMock.mockReturnValue({
        isFetching: false,
        error: null,
        data: undefined,
        refetch: jest.fn(),
        ...overrides,
      } as never);
    // The device state while a pull locates or after it: the hook is rendered with it again.
    const deviceIs = (isLocating: boolean, result: LocationResult | undefined) =>
      useCurrentPositionMock.mockReturnValue({
        locate: jest.fn(),
        locateAsync: jest.fn(),
        isLocating,
        result,
      } as never);

    beforeEach(() => {
      refetchStationsMock.mockResolvedValue(LIST);
      mockStoredCache();
    });

    // Like the real hook: the stored list is only read when the caller says the search failed.
    const mockStoredCache = () =>
      usePriceCacheMock.mockImplementation((_fresh, _origin, failedFlag) =>
        failedFlag ? stored : null,
      );
    /** The 3rd argument ("the search failed") of the latest usePriceCache call. */
    const lastFailedFlag = () => usePriceCacheMock.mock.calls.at(-1)?.[2];

    function startPull() {
      const h = callHook({ location: LOCATED, located: MOVED, prices: failed, stored });
      mockStoredCache();
      expect(h.hook.view.kind).toBe("storedList");
      return { ...h, pull: h.hook.refresh() };
    }

    it("keeps the stored list refreshing while the device is located again", async () => {
      const { render, pull } = startPull();
      deviceIs(true, undefined);
      pricesOf({});
      expect(render().view).toMatchObject({ kind: "storedList", refreshing: true });

      deviceIs(false, MOVED);
      pricesOf({ isFetching: true });
      expect(render().view).toMatchObject({ kind: "storedList", refreshing: true });

      await pull;
      pricesOf({ data: LIST });
      expect(render().view).toMatchObject({
        kind: "list",
        refreshing: false,
        refreshFailed: false,
      });
    });

    it("brings the stored list back when the pull fails again", async () => {
      refetchStationsMock.mockRejectedValue(new Error("network"));
      const { render, pull } = startPull();
      deviceIs(false, MOVED);
      pricesOf({ isFetching: true });
      render();

      await pull;
      pricesOf(failed);
      expect(render().view).toMatchObject({ kind: "storedList", refreshing: false });
    });

    it("keeps the stored list while a refresh around a place runs, without locating", async () => {
      const { choosePlace, render, locateAsync } = callHook({
        location: LOCATED,
        prices: failed,
        stored,
      });
      choosePlace({ label: "Ulm", lat: 48.4, lng: 9.99 });
      mockStoredCache();
      const place = render();
      expect(place.view.kind).toBe("storedList");

      const pull = place.refresh();
      pricesOf({ isFetching: true });
      expect(render().view).toMatchObject({ kind: "storedList", refreshing: true });
      await pull;

      expect(locateAsync).not.toHaveBeenCalled();
      expect(refetchStationsMock).toHaveBeenCalledTimes(1);
    });

    it("keeps the stored list when locating gives no fix (unavailable)", async () => {
      const { render, pull } = startPull();
      deviceIs(false, { kind: "unavailable" });
      pricesOf({});
      await pull;
      expect(render().view).toMatchObject({ kind: "storedList", refreshing: false });
    });

    it("forgets the failure after a successful pull: a later failed pull shows a list with banner", async () => {
      const { render, pull } = startPull();
      deviceIs(false, MOVED);
      pricesOf({ isFetching: true });
      render();
      await pull;
      pricesOf({ data: LIST });
      const next = render();
      expect(next.view).toMatchObject({ kind: "list", refreshFailed: false });
      render(); // the carried-over flag is reset during the render above

      refetchStationsMock.mockRejectedValue(new Error("network"));
      const second = render().refresh();
      pricesOf({ data: LIST, isFetching: true });
      render();
      await second;
      pricesOf({ data: LIST, error: failed.error });
      expect(render().view).toMatchObject({ kind: "list", refreshFailed: true });
      expect(lastFailedFlag()).toBe(false);
    });

    it("forgets the stored list when the user starts a new search (radius)", () => {
      const { render } = startPull();
      render().setRadiusKm(10);
      pricesOf({ isFetching: true });
      expect(render().view).toEqual({ kind: "loading" });
      expect(lastFailedFlag()).toBe(false);
    });

    it.each<LocationResult>([{ kind: "denied", canAskAgain: true }, { kind: "permissionError" }])(
      "shows the explanation when locating gives %j",
      async (result) => {
        const { render, pull } = startPull();
        deviceIs(false, result);
        pricesOf({});
        await pull;
        expect(render().view).toMatchObject({ kind: "locationProblem", problem: result.kind });
      },
    );
  });

  describe("highlight (M10)", () => {
    const CHEAP_AND_NEAR: StationList = {
      ...LIST,
      stations: [
        { ...LIST.stations[0], id: "near", distanceMeters: 500 },
        {
          ...LIST.stations[0],
          id: "cheap",
          distanceMeters: 2000,
          pricesTenthCents: { e5: null, e10: 1699, diesel: null },
        },
      ],
    };

    function listHighlight(setup: Setup) {
      const { view } = callHook({ location: LOCATED, ...setup }).hook;
      if (view.kind !== "list") throw new Error(`expected the list view, got ${view.kind}`);
      return view.highlight;
    }

    it("marks the cheapest station for the fuel and computes the savings for the tank", () => {
      const highlight = listHighlight({
        vehicle: { fuelType: "e10", tankCapacityMl: 50_000 },
        prices: { data: CHEAP_AND_NEAR },
      });
      // 40 L × 5 ct/L = 2.00 €
      expect(highlight).toMatchObject({ cheapestId: "cheap", savings: { cents: 200 } });
    });

    it("calculates the savings for the share of the tank the user chose and stores it", () => {
      const vehicle = { fuelType: "e10", tankCapacityMl: 50_000 } as const;
      const { hook, render } = callHook({
        vehicle,
        location: LOCATED,
        prices: { data: CHEAP_AND_NEAR },
      });
      hook.setSavings({ tankSharePercent: 25 });
      const next = render();
      expect(next.selection.tankSharePercent).toBe(25);
      expect(saveSavingsSettings).toHaveBeenCalledWith({
        tankSharePercent: 25,
        detourSetting: "on",
      });
      if (next.view.kind !== "list") throw new Error("expected the list view");
      // 12.5 L: 21.86 € (near) − 21.24 € (cheap), both rounded to cents first
      expect(next.view.highlight?.savings?.cents).toBe(62);
    });

    it("keeps the other setting when only one is changed", () => {
      const { hook, render } = callHook({ location: LOCATED });
      hook.setSavings({ tankSharePercent: 100 });
      render().setSavings({ detourSetting: "off" });
      expect(saveSavingsSettings).toHaveBeenLastCalledWith({
        tankSharePercent: 100,
        detourSetting: "off",
      });
      expect(render().selection).toMatchObject({ tankSharePercent: 100, detourSetting: "off" });
    });

    it("keeps the label without a vehicle, but has no savings", () => {
      const highlight = listHighlight({ prices: { data: CHEAP_AND_NEAR } });
      expect(highlight).toEqual({ cheapestId: "cheap", detour: "unknown", savings: null });
    });
  });

  describe("selection (chips)", () => {
    it("starts with the default fuel type, 5 km and by price without an active vehicle", () => {
      const { hook } = callHook();
      expect(hook.selection).toEqual({
        fuelType: "e10",
        radiusKm: 5,
        sortOrder: "price",
        detourIncluded: false,
        tankSharePercent: 80,
        detourSetting: "on",
      });
      expect(lastStationsCall().order).toMatchObject(hook.selection);
    });

    it.each<FuelType>(["e5", "e10", "diesel"])(
      "preselects the fuel type %s of the active vehicle",
      (fuelType) => {
        const { hook } = callHook({ vehicle: { fuelType } });
        expect(hook.selection.fuelType).toBe(fuelType);
      },
    );

    it("switches the fuel type without a new search or request", () => {
      const { hook, render, refetch, locate, removeQueries } = callHook({
        vehicle: { fuelType: "diesel" },
        location: LOCATED,
      });
      hook.setFuelType("e5");
      const next = render();
      expect(next.selection).toEqual({
        fuelType: "e5",
        radiusKm: 5,
        sortOrder: "price",
        detourIncluded: false,
        tankSharePercent: 80,
        detourSetting: "on",
      });
      expect(lastStationsCall().search).toEqual({ position: POSITION, radiusKm: 5 });
      expect(refetch).not.toHaveBeenCalled();
      expect(locate).not.toHaveBeenCalled();
      expect(removeQueries).not.toHaveBeenCalled();
    });

    it("switches the sort order without a new search or request", () => {
      const { hook, render, refetch, locate, removeQueries } = callHook({ location: LOCATED });
      hook.setSortOrder("distance");
      const next = render();
      expect(next.selection).toEqual({
        fuelType: "e10",
        radiusKm: 5,
        sortOrder: "distance",
        detourIncluded: false,
        tankSharePercent: 80,
        detourSetting: "on",
      });
      expect(lastStationsCall().search).toEqual({ position: POSITION, radiusKm: 5 });
      expect(refetch).not.toHaveBeenCalled();
      expect(locate).not.toHaveBeenCalled();
      expect(removeQueries).not.toHaveBeenCalled();
    });

    it("keeps fuel type and sort order when the radius changes", () => {
      const { hook, render } = callHook({ vehicle: { fuelType: "diesel" }, location: LOCATED });
      hook.setFuelType("e5");
      hook.setSortOrder("distance");
      hook.setRadiusKm(10);
      expect(render().selection).toEqual({
        fuelType: "e5",
        radiusKm: 10,
        sortOrder: "distance",
        detourIncluded: false,
        tankSharePercent: 80,
        detourSetting: "on",
      });
    });

    it("keeps the whole selection when the user locates again", () => {
      const { hook, render, removeQueries } = callHook({ location: LOCATED });
      hook.setFuelType("diesel");
      hook.setRadiusKm(25);
      hook.setSortOrder("distance");
      render().relocate?.();
      expect(removeQueries).toHaveBeenCalledTimes(1);
      expect(render().selection).toEqual({
        fuelType: "diesel",
        radiusKm: 25,
        sortOrder: "distance",
        detourIncluded: false,
        tankSharePercent: 80,
        detourSetting: "on",
      });
    });

    it("preselects the fuel type of a vehicle that loads late", () => {
      const { render } = callHook();
      useActiveVehicleMock.mockReturnValue({ id: "v1", fuelType: "diesel" } as Vehicle);
      expect(render().selection.fuelType).toBe("diesel");
    });

    it("keeps the fuel chip choice while the same vehicle is active", () => {
      const { hook, render } = callHook({ vehicle: { id: "v1", fuelType: "diesel" } });
      hook.setFuelType("e5");
      expect(render().selection.fuelType).toBe("e5");
      expect(render().selection.fuelType).toBe("e5");
    });

    it("applies the fuel chip choice only to the vehicle it was made for", () => {
      const { hook, render } = callHook({ vehicle: { id: "v1", fuelType: "diesel" } });
      hook.setFuelType("e5");
      useActiveVehicleMock.mockReturnValue({ id: "v2", fuelType: "e10" } as Vehicle);
      expect(render().selection.fuelType).toBe("e10");
      useActiveVehicleMock.mockReturnValue({ id: "v1", fuelType: "diesel" } as Vehicle);
      expect(render().selection.fuelType).toBe("e5");
    });

    it("searches again with the radius the user picks", () => {
      const { hook, render } = callHook({ location: LOCATED });
      hook.setRadiusKm(10);
      render();
      expect(lastStationsCall().search).toEqual({ position: POSITION, radiusKm: 10 });
    });
  });

  describe("search handed to useStations (M9: nothing without a position)", () => {
    it.each<[string, LocationResult | undefined]>([
      ["undefined", undefined],
      ["denied", { kind: "denied", canAskAgain: true }],
      ["unavailable", { kind: "unavailable" }],
      ["permissionError", { kind: "permissionError" }],
    ])("requests nothing while the location is %s", (_name, location) => {
      callHook({ location });

      expect(useStationsMock.mock.calls[0][0]).toBeNull();
    });

    it("searches the located position with a radius of 5 km", () => {
      callHook({ location: LOCATED });

      expect(useStationsMock.mock.calls[0][0]).toEqual({ position: POSITION, radiusKm: 5 });
    });
  });

  describe("approximate", () => {
    it("is true for an approximate position", () => {
      const location: LocationResult = { kind: "located", position: POSITION, approximate: true };
      expect(callHook({ location }).hook.approximate).toBe(true);
    });

    it("is false for a precise position", () => {
      expect(callHook({ location: LOCATED }).hook.approximate).toBe(false);
    });

    it.each<[string, LocationResult | undefined]>([
      ["undefined", undefined],
      ["denied", { kind: "denied", canAskAgain: true }],
    ])("is false while the location is %s", (_name, location) => {
      expect(callHook({ location }).hook.approximate).toBe(false);
    });
  });

  describe("approximate while refreshing", () => {
    const APPROXIMATE: LocationResult = { kind: "located", position: POSITION, approximate: true };
    /** Device without a result: a locate is running or none was ever there. */
    const noResult = (isLocating: boolean) =>
      useCurrentPositionMock.mockReturnValue({
        locate: jest.fn(),
        locateAsync: jest.fn(),
        isLocating,
        result: undefined,
      } as never);

    /** Refreshes from `before`; returns `approximate` while locating and `render` for after. */
    async function refreshFrom(
      before: LocationResult,
      { locateFails = false, refetchFails = false } = {},
    ) {
      refetchStationsMock.mockImplementation(() =>
        refetchFails ? Promise.reject(new Error("network")) : Promise.resolve(LIST),
      );
      const { hook, render, locateAsync } = callHook({ location: before });
      let whileLocating: boolean | undefined;
      locateAsync.mockImplementation(async () => {
        noResult(true); // a new locate resets the mutation result until the new one arrives
        whileLocating = render().approximate;
        if (locateFails) throw new Error("locate failed");
        return APPROXIMATE;
      });
      await hook.refresh();
      return { whileLocating, render };
    }

    it("keeps the hint while the new location is not there yet", async () => {
      expect((await refreshFrom(APPROXIMATE)).whileLocating).toBe(true);
    });

    it("does not show the hint while locating if the old position was precise", async () => {
      expect((await refreshFrom(LOCATED)).whileLocating).toBe(false);
    });

    it.each([
      ["succeeded", {}],
      ["failed to locate", { locateFails: true }],
      ["failed to fetch the prices", { refetchFails: true }],
    ])("forgets the old state once the refresh %s", async (_name, options) => {
      const { render } = await refreshFrom(APPROXIMATE, options);
      noResult(false); // no location to fall back on: only the stored state could still say true

      expect(render().approximate).toBe(false);
    });
  });

  describe("actions", () => {
    it("retry refetches the prices once and does not locate", () => {
      const { hook, refetch, locate } = callHook({ location: LOCATED });

      hook.retry();

      expect(refetch).toHaveBeenCalledTimes(1);
      expect(locate).not.toHaveBeenCalled();
    });

    it("relocate drops the cached stations before it locates", () => {
      const { hook, removeQueries, locate, calls } = callHook({ location: LOCATED });

      hook.relocate?.();

      expect(removeQueries).toHaveBeenCalledTimes(1);
      expect(removeQueries).toHaveBeenCalledWith({ queryKey: STATIONS_KEY });
      expect(locate).toHaveBeenCalledTimes(1);
      expect(calls).toEqual(["removeQueries", "locate"]);
    });

    it("locate does not touch the cache", () => {
      const { hook, removeQueries, locate } = callHook();

      hook.locate();

      expect(locate).toHaveBeenCalledTimes(1);
      expect(removeQueries).not.toHaveBeenCalled();
    });

    it("does nothing on its own when the hook is called", () => {
      const { locate, refetch, removeQueries } = callHook();

      expect(locate).not.toHaveBeenCalled();
      expect(refetch).not.toHaveBeenCalled();
      expect(removeQueries).not.toHaveBeenCalled();
    });
  });

  describe("searched place (M9, M15)", () => {
    const ULM: PlaceResult = { label: "Ulm", lat: 48.4, lng: 9.99 };

    it("searches around the place without locating the device", () => {
      const { choosePlace, render, locate } = callHook({ isLocating: true });
      choosePlace(ULM);
      const next = render();
      expect(lastStationsCall().search).toEqual({
        position: { lat: 48.4, lng: 9.99 },
        radiusKm: 5,
      });
      expect(next.view.kind).toBe("loading"); // not "locating": the device is not asked
      expect(next.placeSearch.originLabel).toBe("Ulm");
      expect(next.approximate).toBe(false);
      expect(locate).not.toHaveBeenCalled();
    });

    it("also works when the device location was denied", () => {
      const { choosePlace, render, locate, locateAsync } = callHook({
        location: { kind: "denied", canAskAgain: false },
      });
      choosePlace(ULM);
      const next = render();
      expect(lastStationsCall().search).toEqual({
        position: { lat: 48.4, lng: 9.99 },
        radiusKm: 5,
      });
      expect(next.view.kind).toBe("loading");
      expect(next.placeSearch.originLabel).toBe("Ulm");
      expect(locate).not.toHaveBeenCalled();
      expect(locateAsync).not.toHaveBeenCalled();
    });

    it("offers no relocate around a place, but around the device", () => {
      const { hook, choosePlace, render } = callHook({ location: LOCATED });
      expect(hook.relocate).toBeDefined();
      choosePlace(ULM);
      expect(render().relocate).toBeUndefined();
    });

    it.each([
      ["locate", (h: ReturnType<typeof hookUnderTest>) => h.locate()],
      ["onUseDevice", (h: ReturnType<typeof hookUnderTest>) => h.placeSearch.onUseDevice()],
    ])("%s drops the place, resets the field and locates", (_name, act) => {
      const { choosePlace, render, locate, resetField } = callHook();
      choosePlace(ULM);

      act(render());

      expect(render().placeSearch.originLabel).toBeNull();
      expect(resetField).toHaveBeenCalledTimes(1);
      expect(locate).toHaveBeenCalledTimes(1);
    });

    it.each([
      ["locate", (h: ReturnType<typeof hookUnderTest>) => h.locate()],
      ["onUseDevice", (h: ReturnType<typeof hookUnderTest>) => h.placeSearch.onUseDevice()],
    ])("%s without a place leaves the field alone but still locates", (_name, act) => {
      const { hook, locate, resetField } = callHook();

      act(hook);

      expect(resetField).not.toHaveBeenCalled();
      expect(locate).toHaveBeenCalledTimes(1);
    });

    it("goes back to the device: drops the place and the typed text, then locates", () => {
      const { choosePlace, render, locate, resetField } = callHook();
      choosePlace(ULM);
      render().placeSearch.onUseDevice();
      const next = render();
      expect(next.placeSearch.originLabel).toBeNull();
      expect(resetField).toHaveBeenCalledTimes(1);
      expect(locate).toHaveBeenCalledTimes(1);
      expect(lastStationsCall().search).toBeNull();
    });

    it("refreshes around the place without locating the device", async () => {
      const { choosePlace, render, locateAsync } = callHook();
      choosePlace(ULM);
      await render().refresh();
      expect(locateAsync).not.toHaveBeenCalled();
      expect(refetchStations).toHaveBeenCalledWith(expect.anything(), {
        position: { lat: 48.4, lng: 9.99 },
        radiusKm: 5,
      });
    });
  });

  describe("searched place after a list was shown (M9)", () => {
    const ULM: PlaceResult = { label: "Ulm", lat: 48.4, lng: 9.99 };
    const BERLIN: PlaceResult = { label: "Berlin", lat: 52.5, lng: 13.4 };

    it("forgets the list of the first place when a second place is chosen", () => {
      const { choosePlace, render } = callHook({ prices: { data: LIST } });
      choosePlace(ULM);
      void render().refresh(); // a pull remembers the list shown (previousList)
      useStationsMock.mockReturnValue({
        isFetching: true,
        error: null,
        data: undefined,
        refetch: jest.fn(),
      } as never);
      expect(render().view.kind).toBe("list");

      choosePlace(BERLIN);

      const next = render();
      expect(next.view).toEqual({ kind: "loading" });
      expect(next.placeSearch.originLabel).toBe("Berlin");
    });

    it("retries the search around the place without locating the device", () => {
      const { choosePlace, render, refetch, locate, locateAsync } = callHook();
      choosePlace(ULM);

      render().retry();

      expect(refetch).toHaveBeenCalledTimes(1);
      expect(locate).not.toHaveBeenCalled();
      expect(locateAsync).not.toHaveBeenCalled();
    });

    it("keeps the place when the radius changes", () => {
      const { choosePlace, render } = callHook({ location: LOCATED });
      choosePlace(ULM);

      render().setRadiusKm(10);

      const next = render();
      expect(lastStationsCall().search).toEqual({
        position: { lat: 48.4, lng: 9.99 },
        radiusKm: 10,
      });
      expect(next.placeSearch.originLabel).toBe("Ulm");
    });

    it("prefers the place over an approximate device location", () => {
      const { hook, choosePlace, render } = callHook({
        location: { kind: "located", position: POSITION, approximate: true },
      });
      expect(hook.approximate).toBe(true);

      choosePlace(ULM);

      const next = render();
      expect(next.approximate).toBe(false);
      expect(lastStationsCall().search?.position).toEqual({ lat: 48.4, lng: 9.99 });
    });
  });

  describe("refresh (pull-to-refresh and button)", () => {
    const MOVED: LocationResult = {
      kind: "located",
      position: { lat: 52.5, lng: 13.4 },
      approximate: false,
    };
    const pricesOf = (overrides: object) =>
      useStationsMock.mockReturnValue({
        isFetching: false,
        error: null,
        data: undefined,
        refetch: jest.fn(),
        ...overrides,
      } as never);

    beforeEach(() => {
      refetchStationsMock.mockResolvedValue(LIST);
    });

    it("locates, then asks the prices of the new position without clearing the cache", async () => {
      const { hook, removeQueries, locateAsync } = callHook({
        location: LOCATED,
        located: MOVED,
        prices: { data: LIST },
      });

      await hook.refresh();

      expect(locateAsync).toHaveBeenCalledTimes(1);
      expect(removeQueries).not.toHaveBeenCalled();
      expect(refetchStationsMock).toHaveBeenCalledWith(expect.anything(), {
        position: MOVED.position,
        radiusKm: 5,
      });
    });

    it("asks no prices for the device when a place was chosen while locating", async () => {
      const ULM: PlaceResult = { label: "Ulm", lat: 48.4, lng: 9.99 };
      const { hook, choosePlace, locateAsync } = callHook({ location: LOCATED });
      let finishLocating: (result: LocationResult) => void = () => undefined;
      locateAsync.mockImplementation(
        () => new Promise<LocationResult>((resolve) => (finishLocating = resolve)),
      );

      const refreshing = hook.refresh();
      choosePlace(ULM);
      finishLocating(MOVED);
      await refreshing;

      expect(refetchStationsMock).not.toHaveBeenCalled();
    });

    it("uses the radius chosen while it ran, not the one it started with", async () => {
      const { hook, render, locateAsync } = callHook({ location: LOCATED, located: MOVED });
      locateAsync.mockImplementation(async () => {
        render().setRadiusKm(25);
        return MOVED;
      });

      await hook.refresh();

      expect(refetchStationsMock).toHaveBeenCalledWith(expect.anything(), {
        position: MOVED.position,
        radiusKm: 25,
      });
    });

    it.each<[string, LocationResult | undefined]>([
      ["denied", { kind: "denied", canAskAgain: false }],
      ["unavailable", { kind: "unavailable" }],
      ["a locate that was already running", undefined],
    ])("asks no prices when locating gives %s", async (_name, located) => {
      const { hook } = callHook({ location: LOCATED, located });

      await hook.refresh();

      expect(refetchStationsMock).not.toHaveBeenCalled();
    });

    it("keeps the list with refreshFailed when the new position's search fails", async () => {
      refetchStationsMock.mockRejectedValue(new Error("network"));
      const { hook, render } = callHook({
        location: LOCATED,
        located: MOVED,
        prices: { data: LIST },
      });

      await expect(hook.refresh()).resolves.toBeUndefined();
      // The new position has no data, only the error; the list from before is what is shown.
      pricesOf({ error: { code: "upstreamUnavailable" } as StationsError });
      const { view } = render();

      expect(view).toMatchObject({ kind: "list", refreshing: false, refreshFailed: true });
      expect(view.kind === "list" && view.list.stations).toEqual(LIST.stations);
    });

    it("forgets the old list once the new search succeeded", async () => {
      const { hook, render } = callHook({
        location: LOCATED,
        located: MOVED,
        prices: { data: LIST },
      });

      await hook.refresh();
      pricesOf({});

      expect(render().view).toEqual({ kind: "loading" });
    });

    it.each([
      ["a new radius", (h: ReturnType<typeof hookUnderTest>) => h.setRadiusKm(10)],
      ["locate", (h: ReturnType<typeof hookUnderTest>) => h.locate()],
      ["relocate", (h: ReturnType<typeof hookUnderTest>) => h.relocate?.()],
    ])("shows no old list after a failed refresh when the user starts %s", async (_name, act) => {
      refetchStationsMock.mockRejectedValue(new Error("network"));
      const { hook, render } = callHook({
        location: LOCATED,
        located: MOVED,
        prices: { data: LIST },
      });
      await hook.refresh();
      pricesOf({ error: { code: "upstreamUnavailable" } as StationsError });

      act(render());
      pricesOf({ error: { code: "upstreamUnavailable" } as StationsError });

      expect(render().view).toEqual({ kind: "error", code: "upstreamUnavailable" });
    });

    it("resets the refreshing state after a failed pull and a second pull works", async () => {
      refetchStationsMock.mockRejectedValueOnce(new Error("network"));
      const { hook, render, locateAsync } = callHook({
        location: LOCATED,
        located: MOVED,
        prices: { data: LIST },
      });

      await hook.refresh();
      expect(render().view).toMatchObject({ kind: "list", refreshing: false });
      await render().refresh();

      expect(locateAsync).toHaveBeenCalledTimes(2);
      expect(refetchStationsMock).toHaveBeenCalledTimes(2);
    });

    it("ignores a second pull before the first one has re-rendered", async () => {
      const { hook, locateAsync } = callHook({ location: LOCATED, located: MOVED });

      // Both calls come from the same render: the closure's state still says "not refreshing".
      await Promise.all([hook.refresh(), hook.refresh()]);

      expect(locateAsync).toHaveBeenCalledTimes(1);
      expect(refetchStationsMock).toHaveBeenCalledTimes(1);
    });

    it("ignores retry while a refresh runs", () => {
      const { hook, refetch } = callHook({
        location: LOCATED,
        located: MOVED,
        prices: { data: LIST },
      });
      refetchStationsMock.mockReturnValue(new Promise(() => undefined));

      void hook.refresh();
      hook.retry();

      expect(refetch).not.toHaveBeenCalled();
    });

    it("ignores a refresh while a user retry runs", async () => {
      const { hook, locateAsync } = callHook({
        location: LOCATED,
        located: MOVED,
        prices: { data: LIST },
      });
      mockRetryRunning = true;

      await hook.refresh();

      expect(locateAsync).not.toHaveBeenCalled();
      expect(refetchStationsMock).not.toHaveBeenCalled();
    });

    it("refreshes instead of refetching when retry runs without a position", async () => {
      const { hook, refetch, locateAsync } = callHook({
        location: { kind: "unavailable" },
        located: MOVED,
        prices: { data: LIST },
      });

      hook.retry();
      await Promise.resolve();

      expect(refetch).not.toHaveBeenCalled();
      expect(locateAsync).toHaveBeenCalledTimes(1);
    });
  });

  describe("failure banner during a retry (M15)", () => {
    const MOVED: LocationResult = {
      kind: "located",
      position: { lat: 52.5, lng: 13.4 },
      approximate: false,
    };
    const NETWORK_ERROR = { code: "network" } as StationsError;
    const pricesOf = (overrides: object) =>
      useStationsMock.mockReturnValue({
        isFetching: false,
        error: null,
        data: undefined,
        refetch: jest.fn(),
        ...overrides,
      } as never);
    /** A request that stays open until the test settles it. */
    function pending() {
      let settle: () => void = () => undefined;
      const promise = new Promise<void>((resolve) => (settle = resolve));
      return { promise, settle: () => settle() };
    }

    beforeEach(() => {
      refetchStationsMock.mockResolvedValue(LIST);
    });

    it("keeps the banner of a refetch without data until it succeeded", async () => {
      // A failed refresh left the old list on screen; the new position's query has no data.
      refetchStationsMock.mockRejectedValue(new Error("network"));
      const { hook, render } = callHook({
        location: LOCATED,
        located: MOVED,
        prices: { data: LIST },
      });
      await hook.refresh();
      const refetch = pending();
      pricesOf({ error: NETWORK_ERROR, refetch: jest.fn(() => refetch.promise) });
      const failed = render();
      expect(failed.view).toMatchObject({ kind: "list", refreshFailed: true });

      failed.retry();
      // TanStack resets the error of a query without data when it is fetched again.
      pricesOf({ isFetching: true, error: null });
      expect(render().view).toMatchObject({ kind: "list", refreshing: true, refreshFailed: true });

      refetch.settle();
      await refetch.promise;
      pricesOf({ data: LIST });
      expect(render().view).toMatchObject({
        kind: "list",
        refreshing: false,
        refreshFailed: false,
      });
    });

    it("keeps the banner of a refresh (locating first) until it succeeded", async () => {
      const locating = pending();
      const { hook, render, locateAsync } = callHook({
        location: { kind: "unavailable" },
        prices: { data: LIST },
      });
      locateAsync.mockImplementation(async () => {
        await locating.promise;
        return MOVED;
      });
      expect(hook.view).toMatchObject({ kind: "list", refreshFailed: true });

      hook.retry();
      // While the device is located again, its last result is gone.
      useCurrentPositionMock.mockReturnValue({
        locate: jest.fn(),
        locateAsync,
        isLocating: true,
        result: undefined,
      } as never);
      expect(render().view).toMatchObject({ kind: "list", refreshing: true, refreshFailed: true });
    });

    it.each<[string, (h: ReturnType<typeof callHook>) => void]>([
      ["a new radius", (h) => h.render().setRadiusKm(10)],
      ["another place", (h) => h.choosePlace({ label: "Ulm", lat: 48.4, lng: 9.99 })],
    ])("drops the banner if the user starts %s while a refresh with the banner runs", (_n, act) => {
      const h = callHook({
        location: LOCATED,
        located: MOVED,
        prices: { data: LIST, error: NETWORK_ERROR },
      });
      refetchStationsMock.mockReturnValue(new Promise(() => undefined));
      void h.hook.refresh();
      expect(h.render().view).toMatchObject({ refreshing: true, refreshFailed: true });

      act(h);
      pricesOf({ data: LIST }); // the other search is cached and has no error
      expect(h.render().view).toMatchObject({ refreshing: true, refreshFailed: false });
    });

    it("keeps the banner when a retry ends while a refresh still runs", async () => {
      const retryRequest = pending();
      const { render } = callHook({
        location: LOCATED,
        located: MOVED,
        prices: { data: LIST, error: NETWORK_ERROR },
      });
      pricesOf({
        data: LIST,
        error: NETWORK_ERROR,
        refetch: jest.fn(() => retryRequest.promise),
      });
      render().retry();
      refetchStationsMock.mockReturnValue(new Promise(() => undefined));
      void render().refresh();

      retryRequest.settle();
      await retryRequest.promise;
      await Promise.resolve();

      expect(render().view).toMatchObject({ refreshing: true, refreshFailed: true });
    });

    it("shows no banner while a pull without an earlier failure runs", () => {
      const { hook, render } = callHook({
        location: LOCATED,
        located: MOVED,
        prices: { data: LIST },
      });
      refetchStationsMock.mockReturnValue(new Promise(() => undefined));

      void hook.refresh();

      expect(render().view).toMatchObject({ kind: "list", refreshing: true, refreshFailed: false });
    });
  });

  describe("view", () => {
    it("is idle before the first tap", () => {
      expect(callHook().hook.view).toEqual({ kind: "idle" });
    });

    it("carries the error code of a failed request without data", () => {
      // Only `code` is read; a plain object avoids loading the api module (Supabase client).
      const error = { code: "rateLimited" } as StationsError;
      const { hook } = callHook({ location: LOCATED, prices: { error } });

      expect(hook.view).toEqual({ kind: "error", code: "rateLimited" });
    });

    it("is empty for a list without stations", () => {
      const data: StationList = { stations: [], fetchedAt: new Date(0) };
      const { hook } = callHook({ location: LOCATED, prices: { data } });

      expect(hook.view).toEqual({
        kind: "empty",
        fetchedAt: data.fetchedAt,
        refreshing: false,
        refreshFailed: false,
      });
    });

    it("carries the list of the prices", () => {
      const { hook } = callHook({ location: LOCATED, prices: { data: LIST } });

      expect(hook.view).toEqual({
        kind: "list",
        list: LIST,
        highlight: { cheapestId: "s", detour: "unknown", savings: null },
        fromPlace: false,
        refreshing: false,
        refreshFailed: false,
      });
    });

    it("is loading while the prices are fetched", () => {
      const { hook } = callHook({ location: LOCATED, prices: { isFetching: true } });

      expect(hook.view).toEqual({ kind: "loading" });
    });

    it("is locating while the device is located", () => {
      expect(callHook({ isLocating: true }).hook.view).toEqual({ kind: "locating" });
    });
  });
});
