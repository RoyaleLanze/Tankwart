import { useQueryClient } from "@tanstack/react-query";

import { useActiveVehicle } from "@/features/vehicles/hooks/useActiveVehicle";
import type { Vehicle } from "@/features/vehicles/types";

import type { StationsError } from "../api/stationsApi";
import type { LocationResult } from "../logic/locationResult";
import { DEFAULT_FUEL_TYPE, DEFAULT_SEARCH_OPTIONS } from "../logic/stationsView";
import type { StationList } from "../types";
import { useCurrentPosition } from "./useCurrentPosition";
import { useNearbyStations as hookUnderTest } from "./useNearbyStations";
import { STATIONS_KEY, useStations } from "./useStations";

// Factory mocks: the hook is called without a renderer, so every hook it uses is replaced.
jest.mock("@/features/vehicles/hooks/useActiveVehicle", () => ({ useActiveVehicle: jest.fn() }));
jest.mock("./useCurrentPosition", () => ({ useCurrentPosition: jest.fn() }));
jest.mock("./useStations", () => ({
  STATIONS_KEY: ["stations"],
  useStations: jest.fn(),
}));
jest.mock("@tanstack/react-query", () => ({ useQueryClient: jest.fn() }));

const useActiveVehicleMock = jest.mocked(useActiveVehicle);
const useCurrentPositionMock = jest.mocked(useCurrentPosition);
const useStationsMock = jest.mocked(useStations);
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
  vehicle?: Pick<Vehicle, "fuelType">;
  location?: LocationResult;
  isLocating?: boolean;
  prices?: { isFetching?: boolean; error?: StationsError | null; data?: StationList };
};

/** Arranges the mocked dependencies and calls the hook directly (no renderer in this project). */
function callHook({ vehicle, location, isLocating = false, prices = {} }: Setup = {}) {
  const calls: string[] = [];
  const removeQueries = jest.fn(() => calls.push("removeQueries"));
  const locate = jest.fn(() => calls.push("locate"));
  const refetch = jest.fn(() => Promise.resolve());
  useQueryClientMock.mockReturnValue({ removeQueries } as never);
  useActiveVehicleMock.mockReturnValue(vehicle as Vehicle | undefined);
  useCurrentPositionMock.mockReturnValue({ locate, isLocating, result: location } as never);
  useStationsMock.mockReturnValue({
    isFetching: prices.isFetching ?? false,
    error: prices.error ?? null,
    data: prices.data,
    refetch,
  } as never);
  const hook = hookUnderTest();
  return { hook, removeQueries, locate, refetch, calls };
}

describe("useNearbyStations", () => {
  afterEach(() => jest.resetAllMocks());

  describe("fuel type and sort order", () => {
    it("uses the default fuel type without an active vehicle", () => {
      const { hook } = callHook();

      expect(useStationsMock.mock.calls[0][1]).toEqual({
        fuelType: DEFAULT_FUEL_TYPE,
        sortOrder: DEFAULT_SEARCH_OPTIONS.sortOrder,
      });
      expect(hook.fuelType).toBe(DEFAULT_FUEL_TYPE);
    });

    it("uses the fuel type of the active vehicle", () => {
      const { hook } = callHook({ vehicle: { fuelType: "diesel" } });

      expect(useStationsMock.mock.calls[0][1]).toEqual({
        fuelType: "diesel",
        sortOrder: DEFAULT_SEARCH_OPTIONS.sortOrder,
      });
      expect(hook.fuelType).toBe("diesel");
    });

    it("exposes the default radius", () => {
      expect(callHook().hook.radiusKm).toBe(DEFAULT_SEARCH_OPTIONS.radiusKm);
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

  describe("actions", () => {
    it("retry refetches the prices once and does not locate", () => {
      const { hook, refetch, locate } = callHook({ location: LOCATED });

      hook.retry();

      expect(refetch).toHaveBeenCalledTimes(1);
      expect(locate).not.toHaveBeenCalled();
    });

    it("relocate drops the cached stations before it locates", () => {
      const { hook, removeQueries, locate, calls } = callHook({ location: LOCATED });

      hook.relocate();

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

      expect(hook.view).toEqual({ kind: "empty" });
    });

    it("carries the list of the prices", () => {
      const { hook } = callHook({ location: LOCATED, prices: { data: LIST } });

      expect(hook.view).toEqual({ kind: "list", list: LIST });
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
