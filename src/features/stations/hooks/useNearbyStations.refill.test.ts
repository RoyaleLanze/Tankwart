import { useQueryClient } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react-native";

import { useActiveVehicle } from "@/features/vehicles/hooks/useActiveVehicle";
import type { Vehicle } from "@/features/vehicles/types";

import { useCurrentPosition } from "./useCurrentPosition";
import { useNearbyStations } from "./useNearbyStations";
import { usePlaceSearch } from "./usePlaceSearch";
import { usePriceCache } from "./usePriceCache";
import { useStations } from "./useStations";

// The sibling useNearbyStations.test.ts calls the hook without a renderer and therefore replaces
// useMemo; it cannot see whether `refill` stays the same object between renders. This file runs
// the hook in a real renderer (real useMemo, useState) and only mocks what leaves the screen.
jest.mock("@/features/vehicles/hooks/useActiveVehicle", () => ({ useActiveVehicle: jest.fn() }));
jest.mock("./useCurrentPosition", () => ({ useCurrentPosition: jest.fn() }));
jest.mock("./usePlaceSearch", () => ({ usePlaceSearch: jest.fn() }));
jest.mock("./usePriceCache", () => ({ usePriceCache: jest.fn() }));
jest.mock("./useDetourConsumption", () => ({ useDetourConsumption: () => 7_000 }));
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
jest.mock("@/lib/useUserRetry", () => ({
  useUserRetry: (refetch: () => Promise<unknown>) => ({
    retry: () => void refetch(),
    retrying: false,
    isRunning: () => false,
  }),
}));

const TANK_ML = 50_000;
const vehicle = { id: "v1", fuelType: "e5", tankCapacityMl: TANK_ML } as Vehicle;

/** The `refill` the hook handed to the price search in its latest render. */
function latestRefill() {
  const calls = jest.mocked(useStations).mock.calls;
  return calls[calls.length - 1][1].refill;
}

async function arrange(activeVehicle: Vehicle | null = vehicle) {
  jest.mocked(useQueryClient).mockReturnValue({ removeQueries: jest.fn() } as never);
  jest.mocked(useActiveVehicle).mockReturnValue(activeVehicle ?? undefined);
  jest.mocked(useCurrentPosition).mockReturnValue({
    locate: jest.fn(),
    locateAsync: jest.fn(),
    isLocating: false,
    result: undefined,
  } as never);
  jest.mocked(usePriceCache).mockReturnValue(null);
  jest.mocked(usePlaceSearch).mockReturnValue({
    query: "",
    problem: null,
    choices: null,
    reset: jest.fn(),
  } as never);
  jest.mocked(useStations).mockReturnValue({
    isFetching: false,
    error: null,
    data: undefined,
    refetch: jest.fn(),
  } as never);
  return renderHook(() => useNearbyStations());
}

describe("useNearbyStations: refill handed to the price search", () => {
  afterEach(() => {
    jest.resetAllMocks();
  });

  it("is the share of the tank plus the consumption of the detour", async () => {
    await arrange();

    expect(latestRefill()).toEqual({ volumeMl: 40_000, consumptionMlPer100Km: 7_000 });
  });

  it("is undefined without a vehicle, as the tank size is unknown", async () => {
    await arrange(null);

    expect(latestRefill()).toBeUndefined();
  });

  it("stays the same object when the hook renders again", async () => {
    const hook = await arrange();
    const first = latestRefill();

    await hook.rerender({});

    expect(latestRefill()).toBe(first);
  });

  it("stays the same object when only the fuel, the order or the radius change", async () => {
    const hook = await arrange();
    const first = latestRefill();

    await act(async () => hook.result.current.setFuelType("diesel"));
    await act(async () => hook.result.current.setSortOrder("distance"));
    await act(async () => hook.result.current.setRadiusKm(10));

    expect(latestRefill()).toBe(first);
  });

  it("changes with the share of the tank and is then stable again", async () => {
    const hook = await arrange();
    const first = latestRefill();

    await act(async () => hook.result.current.setSavings({ tankSharePercent: 50 }));
    const second = latestRefill();
    await hook.rerender({});

    expect(second).toEqual({ volumeMl: 25_000, consumptionMlPer100Km: 7_000 });
    expect(second).not.toBe(first);
    expect(latestRefill()).toBe(second);
  });

  it("drops the consumption when the detour is switched off", async () => {
    const hook = await arrange();

    await act(async () => hook.result.current.setSavings({ detourSetting: "off" }));

    expect(latestRefill()).toEqual({ volumeMl: 40_000, consumptionMlPer100Km: null });
  });
});
