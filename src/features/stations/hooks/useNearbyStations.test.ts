import { useQueryClient } from "@tanstack/react-query";

import { useActiveVehicle } from "@/features/vehicles/hooks/useActiveVehicle";
import type { Vehicle } from "@/features/vehicles/types";
import { useOnDemandMutation } from "@/lib/useOnDemandMutation";

import type { StationsError } from "../api/stationsApi";
import type { LocationResult } from "../logic/locationResult";
import type { PlaceResult } from "../logic/searchOrigin";
import type { FuelType, StationList } from "../types";
import { useCurrentPosition } from "./useCurrentPosition";
import { useNearbyStations as hookUnderTest } from "./useNearbyStations";
import { STATIONS_KEY, useStations } from "./useStations";

// Factory mocks: the hook is called without a renderer, so every hook it uses is replaced.
jest.mock("@/features/vehicles/hooks/useActiveVehicle", () => ({ useActiveVehicle: jest.fn() }));
jest.mock("./useCurrentPosition", () => ({ useCurrentPosition: jest.fn() }));
jest.mock("@/lib/useOnDemandMutation", () => ({ useOnDemandMutation: jest.fn() }));
jest.mock("./useStations", () => ({
  STATIONS_KEY: ["stations"],
  useStations: jest.fn(),
}));
jest.mock("@tanstack/react-query", () => ({ useQueryClient: jest.fn() }));
// Outside a component useState cannot run: slots that survive between calls act like state does
// between renders (the names start with "mock" so that the hoisted factory may use them).
const mockSlots: unknown[] = [];
let mockSlotIndex = 0;
jest.mock("react", () => ({
  ...jest.requireActual("react"),
  useState: (initial: unknown) => {
    const slot = mockSlotIndex++;
    if (!(slot in mockSlots)) mockSlots[slot] = initial;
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
const useOnDemandMutationMock = jest.mocked(useOnDemandMutation);
const useStationsMock = jest.mocked(useStations);
const useQueryClientMock = jest.mocked(useQueryClient);

const POSITION = { lat: 51.5136, lng: 7.4653 };
const LOCATED: LocationResult = { kind: "located", position: POSITION, approximate: false };
const FOUND: PlaceResult = {
  kind: "found",
  position: { lat: 51.2, lng: 6.8 },
  label: "Düsseldorf",
};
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
  vehicle?: Pick<Vehicle, "fuelType"> & { id?: string };
  location?: LocationResult;
  isLocating?: boolean;
  place?: { data?: PlaceResult; isPending?: boolean };
  prices?: { isFetching?: boolean; error?: StationsError | null; data?: StationList };
};

/** Arranges the mocked dependencies and calls the hook directly (no renderer in this project). */
function callHook({ vehicle, location, isLocating = false, place = {}, prices = {} }: Setup = {}) {
  const calls: string[] = [];
  const removeQueries = jest.fn(() => calls.push("removeQueries"));
  const locate = jest.fn(() => calls.push("locate"));
  const refetch = jest.fn(() => Promise.resolve());
  const geocode = jest.fn();
  useOnDemandMutationMock.mockReturnValue({
    run: geocode,
    isPending: place.isPending ?? false,
    data: place.data,
  });
  useQueryClientMock.mockReturnValue({ removeQueries } as never);
  useActiveVehicleMock.mockReturnValue(vehicle && ({ id: "v1", ...vehicle } as Vehicle));
  useCurrentPositionMock.mockReturnValue({ locate, isLocating, result: location } as never);
  useStationsMock.mockReturnValue({
    isFetching: prices.isFetching ?? false,
    error: prices.error ?? null,
    data: prices.data,
    refetch,
  } as never);
  const render = () => {
    mockSlotIndex = 0;
    return hookUnderTest();
  };
  return { hook: render(), render, removeQueries, locate, refetch, geocode, calls };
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

  describe("selection (chips)", () => {
    it("starts with the default fuel type, 5 km and by price without an active vehicle", () => {
      const { hook } = callHook();
      expect(hook.selection).toEqual({ fuelType: "e10", radiusKm: 5, sortOrder: "price" });
      expect(lastStationsCall().order).toEqual(hook.selection);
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
      expect(next.selection).toEqual({ fuelType: "e5", radiusKm: 5, sortOrder: "price" });
      expect(lastStationsCall().search).toEqual({ position: POSITION, radiusKm: 5 });
      expect(refetch).not.toHaveBeenCalled();
      expect(locate).not.toHaveBeenCalled();
      expect(removeQueries).not.toHaveBeenCalled();
    });

    it("switches the sort order without a new search or request", () => {
      const { hook, render, refetch, locate, removeQueries } = callHook({ location: LOCATED });
      hook.setSortOrder("distance");
      const next = render();
      expect(next.selection).toEqual({ fuelType: "e10", radiusKm: 5, sortOrder: "distance" });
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
      expect(render().selection).toEqual({ fuelType: "e5", radiusKm: 10, sortOrder: "distance" });
    });

    it("keeps the whole selection when the user locates again", () => {
      const { hook, render, removeQueries } = callHook({ location: LOCATED });
      hook.setFuelType("diesel");
      hook.setRadiusKm(25);
      hook.setSortOrder("distance");
      render().relocate();
      expect(removeQueries).toHaveBeenCalledTimes(1);
      expect(render().selection).toEqual({
        fuelType: "diesel",
        radiusKm: 25,
        sortOrder: "distance",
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

  describe("place search", () => {
    it("geocodes the trimmed text of the field on submit, not while typing", () => {
      const { hook, render, geocode } = callHook();
      hook.setPlaceQuery("  Düsseldorf ");
      expect(geocode).not.toHaveBeenCalled();

      render().searchPlace();

      expect(geocode).toHaveBeenCalledTimes(1);
      expect(geocode).toHaveBeenCalledWith("Düsseldorf");
    });

    it("does not geocode an empty field", () => {
      const { hook, render, geocode } = callHook();
      hook.setPlaceQuery("   ");
      render().searchPlace();
      expect(geocode).not.toHaveBeenCalled();
    });

    it("keeps the typed text for the next screen", () => {
      const { hook, render } = callHook();
      hook.setPlaceQuery("Düsseldorf");
      expect(render().placeQuery).toBe("Düsseldorf");
    });

    it("searches the prices around the found place, without approximate hint", () => {
      const { hook, render } = callHook({ location: LOCATED, place: { data: FOUND } });
      hook.setPlaceQuery("Düsseldorf");
      render().searchPlace();

      const next = render();

      expect(lastStationsCall().search).toEqual({ position: FOUND.position, radiusKm: 5 });
      expect(next.originPlace).toBe("Düsseldorf");
      expect(next.approximate).toBe(false);
    });

    it("goes back to the device position when the user locates again", () => {
      const { hook, render, locate } = callHook({ location: LOCATED, place: { data: FOUND } });
      hook.setPlaceQuery("Düsseldorf");
      render().searchPlace();

      render().locate();
      const next = render();

      expect(locate).toHaveBeenCalledTimes(1);
      expect(lastStationsCall().search).toEqual({ position: POSITION, radiusKm: 5 });
      expect(next.originPlace).toBeNull();
    });

    it("empties the place field when the user locates the device", () => {
      const { hook, render } = callHook({ place: { data: FOUND } });
      hook.setPlaceQuery("Düsseldorf");
      render().locate();
      expect(render().placeQuery).toBe("");
    });

    it("is geocoding while the place is looked up", () => {
      expect(callHook({ place: { isPending: true } }).hook.view).toEqual({ kind: "geocoding" });
    });

    it("shows a place that was not found as a problem and requests no prices", () => {
      const { hook, render } = callHook({ place: { data: { kind: "notFound" } } });
      hook.setPlaceQuery("Xyzzy");
      render().searchPlace();

      expect(render().view).toEqual({ kind: "placeProblem", problem: "notFound" });
      expect(lastStationsCall().search).toBeNull();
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
