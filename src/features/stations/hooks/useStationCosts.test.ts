import { renderHook } from "@testing-library/react-native";

import type { CostRoute } from "../logic/detailCosts";
import type { Detour } from "../logic/stationCost";
import type { StationDetail } from "../types";
import { useSavings } from "./useSavings";
import { useStationCosts } from "./useStationCosts";

jest.mock("@/features/vehicles/hooks/useActiveVehicle", () => ({
  useActiveVehicle: () => undefined,
}));
const mockVehicles = jest.fn();
jest.mock("@/features/vehicles/hooks/useVehicles", () => ({ useVehicles: () => mockVehicles() }));
jest.mock("./useSavings", () => ({ useSavings: jest.fn() }));

const STATION: StationDetail = {
  id: "s1",
  name: "Aral",
  brand: null,
  street: null,
  houseNumber: null,
  place: null,
  isOpen: true,
  coordinates: { lat: 48.78, lng: 9.18 },
  pricesTenthCents: { e5: null, e10: 1749, diesel: null },
  openingTimes: [],
  overrides: [],
  wholeDay: false,
  fetchedAt: new Date(0),
};
const ROUTE: CostRoute = { fuelType: "e10", distanceMeters: 5_000 };
const INCLUDED: Detour = { mode: "included", consumptionMlPer100Km: 7_000 };
const REFILL = { volumeMl: 40_000, consumptionMlPer100Km: 7_000 };

beforeEach(() => mockVehicles.mockReturnValue({ data: [] }));

const savings = (refill: typeof REFILL | undefined) =>
  jest.mocked(useSavings).mockReturnValue({
    settings: { tankSharePercent: 80 },
    refill,
    detour: INCLUDED,
  } as ReturnType<typeof useSavings>);

describe("useStationCosts", () => {
  it("gives the breakdown with the refill, share and detour of the list", async () => {
    savings(REFILL);
    const { result } = await renderHook(() => useStationCosts(STATION, ROUTE));
    expect(result.current).toMatchObject({
      status: "ok",
      costs: { refillCents: 6996, detourCents: 159, totalCents: 7155 },
      tankSharePercent: 80,
    });
  });

  it("is null while the station loads", async () => {
    savings(REFILL);
    const { result } = await renderHook(() => useStationCosts(undefined, ROUTE));
    expect(result.current).toBeNull();
  });

  it.each([
    ["without a route from the list", REFILL, null, "noRoute"],
    ["without any vehicle (no refill)", undefined, ROUTE, "noVehicle"],
    [
      "if the station does not sell the fuel",
      REFILL,
      { ...ROUTE, fuelType: "diesel" },
      "fuelNotOffered",
    ],
  ] as const)("says why there are no costs %s", async (_name, refill, route, reason) => {
    savings(refill);
    const { result } = await renderHook(() => useStationCosts(STATION, route));
    expect(result.current).toMatchObject({ status: "unavailable", reason });
  });

  it.each([
    ["still loading", { data: undefined }],
    ["failed", { data: undefined, isError: true }],
    ["there but the active choice still loads", { data: [{ id: "v1" }] }],
  ])("shows nothing about the vehicle while the vehicles are %s", async (_name, vehicles) => {
    mockVehicles.mockReturnValue(vehicles);
    savings(undefined);
    const { result } = await renderHook(() => useStationCosts(STATION, ROUTE));
    expect(result.current).toBeNull();
  });

  it("names a missing route even while the vehicles load", async () => {
    mockVehicles.mockReturnValue({ data: undefined });
    savings(undefined);
    const { result } = await renderHook(() => useStationCosts(STATION, null));
    expect(result.current).toMatchObject({ status: "unavailable", reason: "noRoute" });
  });
});
