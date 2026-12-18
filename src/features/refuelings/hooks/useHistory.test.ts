import { type MutationState, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react-native";
import { createElement, type ReactNode } from "react";

import { useUserId } from "@/features/auth/hooks/sessionContext";
import type { Vehicle } from "@/features/vehicles/types";

import { listRefuelings } from "../api/refuelingsApi";
import { SendError } from "../logic/sendError";
import type { Refueling, RefuelingInput } from "../types";
import type { CreateRefuelingVariables } from "./createRefuelingMutation";
import { QUEUE_REFUELING_MUTATION_KEY } from "./queueRefuelingMutation";
import { useHistory } from "./useHistory";

jest.mock("../api/refuelingsApi", () => ({ listRefuelings: jest.fn() }));
jest.mock("@/features/auth/hooks/sessionContext", () => ({ useUserId: jest.fn() }));
// Factory mock: the queue sends through it, and loading it would load the Supabase client.
jest.mock("@/features/auth/api/authApi", () => ({ loadUserId: jest.fn() }));
const listMock = jest.mocked(listRefuelings);
const userIdMock = jest.mocked(useUserId);

const vehicle: Vehicle = {
  id: "v1",
  name: "Golf",
  fuelType: "e5",
  initialOdometerKm: 50_000,
  tankCapacityMl: 50_000,
  makeModel: null,
  licensePlate: null,
  manufacturerConsumptionMlPer100Km: null,
  createdAt: "2026-01-01",
};

const input: RefuelingInput = {
  refueledOn: "2026-11-20",
  volumeMl: 40_000,
  pricePerLiterTenthCents: 1750,
  totalCents: 7000,
  odometerKm: 55_000,
  stationId: null,
  stationName: "Aral",
  stationAddress: null,
  isFullTank: true,
  previousMissed: false,
  note: null,
};

function stored(id: string, overrides: Partial<RefuelingInput>): Refueling {
  return {
    ...input,
    ...overrides,
    id,
    vehicleId: "v1",
    createdAt: "2026-11-20",
    receiptPath: null,
  };
}

// One refueling in October and two in November; the second one is cheaper than the month's
// average, so it is the only bargain.
const server: Refueling[] = [
  stored("oct", { refueledOn: "2026-10-10", odometerKm: 54_000 }),
  stored("nov1", { refueledOn: "2026-11-05", odometerKm: 54_500, pricePerLiterTenthCents: 1900 }),
  stored("nov2", { refueledOn: "2026-11-20", odometerKm: 55_000, pricePerLiterTenthCents: 1700 }),
];

let queryClient: QueryClient;
const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(QueryClientProvider, { client: queryClient }, children);

/** Puts a refueling that failed to send into the queue, as a failed mutation would be. */
function addFailed(id: string, overrides: Partial<RefuelingInput>) {
  const variables: CreateRefuelingVariables = {
    id,
    userId: "u1",
    vehicleId: "v1",
    input: { ...input, ...overrides },
  };
  const state: MutationState = {
    status: "error",
    variables,
    isPaused: false,
    context: undefined,
    data: undefined,
    error: new SendError("rejected"),
    failureCount: 0,
    failureReason: null,
    submittedAt: Date.UTC(2026, 10, 21),
  };
  queryClient
    .getMutationCache()
    .build(queryClient, { mutationKey: QUEUE_REFUELING_MUTATION_KEY }, state);
}

beforeEach(() => {
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  listMock.mockReset().mockResolvedValue(server);
  userIdMock.mockReturnValue("u1");
});

afterEach(() => queryClient.clear());

describe("useHistory", () => {
  it("has no sections, bargains or insights while the list loads", async () => {
    listMock.mockReturnValue(new Promise(() => undefined));
    const { result } = await renderHook(() => useHistory(vehicle), { wrapper });
    expect(result.current.sections).toBeUndefined();
    expect(result.current.bargains).toBeUndefined();
    expect(result.current.insights).toBeUndefined();
    expect(result.current.isError).toBe(false);
  });

  it("builds month sections, newest month and refueling first", async () => {
    const { result } = await renderHook(() => useHistory(vehicle), { wrapper });
    await waitFor(() => expect(result.current.sections).toBeDefined());
    const { sections } = result.current;
    expect(sections?.map((section) => section.month)).toEqual(["2026-11", "2026-10"]);
    expect(sections?.[0].data.map((entry) => entry.refueling.id)).toEqual(["nov2", "nov1"]);
    expect(sections?.[0].stats).toMatchObject({ refuelingCount: 2, totalCents: 14_000 });
  });

  it("starts the first distance at the initial odometer of the vehicle", async () => {
    const { result } = await renderHook(() => useHistory(vehicle), { wrapper });
    await waitFor(() => expect(result.current.sections).toBeDefined());
    expect(result.current.sections?.[1].data[0].distanceKm).toBe(4_000);
  });

  it("marks the refueling cheaper than the month average as a bargain", async () => {
    const { result } = await renderHook(() => useHistory(vehicle), { wrapper });
    await waitFor(() => expect(result.current.bargains).toBeDefined());
    expect([...(result.current.bargains ?? [])]).toEqual(["nov2"]);
  });

  it("returns an empty list of sections for a vehicle without refuelings", async () => {
    listMock.mockResolvedValue([]);
    const { result } = await renderHook(() => useHistory(vehicle), { wrapper });
    await waitFor(() => expect(result.current.sections).toEqual([]));
    expect(result.current.insights?.size).toBe(0);
  });

  it("shows a failed refueling as a row that counts in no figure", async () => {
    addFailed("failed", { refueledOn: "2026-11-25", odometerKm: 55_400 });
    const { result } = await renderHook(() => useHistory(vehicle), { wrapper });
    await waitFor(() => expect(result.current.sections?.[0].data).toHaveLength(3));
    const [november] = result.current.sections ?? [];
    expect(november.data[0].refueling.id).toBe("failed");
    expect(november.stats).toMatchObject({ refuelingCount: 2, totalCents: 14_000 });
    expect([...(result.current.bargains ?? [])]).toEqual(["nov2"]);
    expect([...(result.current.insights?.keys() ?? [])]).not.toContain("failed");
  });

  it("hides a failed refueling of another user (useUserId never returns nothing, it throws)", async () => {
    userIdMock.mockReturnValue("u2");
    addFailed("failed", { refueledOn: "2026-11-25", odometerKm: 55_400 });
    const { result } = await renderHook(() => useHistory(vehicle), { wrapper });
    await waitFor(() => expect(result.current.sections).toBeDefined());
    const ids = result.current.sections?.flatMap((s) => s.data.map((e) => e.refueling.id));
    expect(ids).not.toContain("failed");
    expect(ids).toHaveLength(3);
  });

  it("reports the load error and loads again on refetch", async () => {
    listMock.mockRejectedValue(new Error("offline"));
    const { result } = await renderHook(() => useHistory(vehicle), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.sections).toBeUndefined();

    listMock.mockResolvedValue(server);
    await result.current.refetch();
    await waitFor(() => expect(result.current.sections).toHaveLength(2));
    expect(result.current.isError).toBe(false);
  });
});
