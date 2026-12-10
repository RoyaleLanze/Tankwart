import { type MutationState, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { createElement, type ReactNode } from "react";

import { useUserId } from "@/features/auth/hooks/sessionContext";
import { listRefuelings } from "@/features/refuelings/api/refuelingsApi";
import type { CreateRefuelingVariables } from "@/features/refuelings/hooks/createRefuelingMutation";
import { QUEUE_REFUELING_MUTATION_KEY } from "@/features/refuelings/hooks/queueRefuelingMutation";
import { SendError } from "@/features/refuelings/logic/sendError";
import type { Refueling, RefuelingInput } from "@/features/refuelings/types";

import type { Vehicle } from "../types";
import { useVehicleFigures } from "./useVehicleFigures";

jest.mock("@/features/refuelings/api/refuelingsApi", () => ({ listRefuelings: jest.fn() }));
jest.mock("@/features/auth/hooks/sessionContext", () => ({ useUserId: jest.fn() }));
// Factory mock: the queue sends through it, and loading it would load the Supabase client.
jest.mock("@/features/auth/api/authApi", () => ({ loadUserId: jest.fn() }));
const listMock = jest.mocked(listRefuelings);
const userIdMock = jest.mocked(useUserId);

const SERVER_KM = 55120;
const QUEUED_KM = 55600;
const input: RefuelingInput = {
  refueledOn: "2026-11-20",
  volumeMl: 41230,
  pricePerLiterTenthCents: 1749,
  totalCents: 7211,
  odometerKm: SERVER_KM,
  stationId: null,
  stationName: "Aral",
  stationAddress: null,
  isFullTank: true,
  previousMissed: false,
  note: null,
};
const server: Refueling[] = [
  { ...input, id: "s1", vehicleId: "v1", createdAt: "2026-11-20", receiptPath: null },
];
const vehicle: Vehicle = {
  id: "v1",
  name: "Golf",
  fuelType: "diesel",
  initialOdometerKm: 50000,
  tankCapacityMl: 50000,
  makeModel: null,
  licensePlate: null,
  manufacturerConsumptionMlPer100Km: null,
  createdAt: "2026-01-01",
};
const vehicles = [vehicle];

let queryClient: QueryClient;
const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(QueryClientProvider, { client: queryClient }, children);

type Owner = { userId?: string; vehicleId?: string; id?: string };

/** Puts a newer refueling into the queue, as a paused or failed mutation would be. */
function addQueued(
  status: "pending" | "error",
  { userId = "u1", vehicleId = "v1", id = "q1" }: Owner = {},
) {
  const variables: CreateRefuelingVariables = {
    id,
    userId,
    vehicleId,
    input: { ...input, refueledOn: "2026-11-25", odometerKm: QUEUED_KM },
  };
  const state: MutationState = {
    status,
    variables,
    isPaused: status === "pending",
    context: undefined,
    data: undefined,
    error: status === "error" ? new SendError("rejected") : null,
    failureCount: 0,
    failureReason: null,
    submittedAt: Date.UTC(2026, 10, 26),
  };
  queryClient
    .getMutationCache()
    .build(queryClient, { mutationKey: QUEUE_REFUELING_MUTATION_KEY }, state);
}

/** The odometer on the card of vehicle v1, once its figures are ready. */
async function loadOdometer(): Promise<number | undefined> {
  const { result } = await renderHook(() => useVehicleFigures(vehicles), { wrapper });
  await waitFor(() => expect(result.current.figuresOf("v1").state.status).toBe("ready"));
  const { state } = result.current.figuresOf("v1");
  return state.status === "ready" ? state.figures.odometerKm : undefined;
}

beforeEach(() => {
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  listMock.mockReset().mockResolvedValue(server);
  userIdMock.mockReturnValue("u1");
});

afterEach(() => queryClient.clear());

describe("useVehicleFigures", () => {
  it("shows the server figures when nothing waits", async () => {
    expect(await loadOdometer()).toBe(SERVER_KM);
  });

  it("counts an own waiting refueling", async () => {
    addQueued("pending");
    expect(await loadOdometer()).toBe(QUEUED_KM);
  });

  it("does not count a failed one", async () => {
    addQueued("error");
    expect(await loadOdometer()).toBe(SERVER_KM);
  });

  it("does not count one of another user", async () => {
    addQueued("pending", { userId: "u2" });
    expect(await loadOdometer()).toBe(SERVER_KM);
  });

  it("does not count one twice that the server list already has", async () => {
    addQueued("pending", { id: "s1" });
    expect(await loadOdometer()).toBe(SERVER_KM);
  });

  it("does not count one of another vehicle", async () => {
    addQueued("pending", { vehicleId: "v2" });
    expect(await loadOdometer()).toBe(SERVER_KM);
  });

  it("flags a failed reload only while the old figures are shown, and retries it", async () => {
    const { result } = await renderHook(() => useVehicleFigures(vehicles), { wrapper });
    await waitFor(() => expect(result.current.figuresOf("v1").state.status).toBe("ready"));
    expect(result.current.refreshFailed).toBe(false);

    listMock.mockRejectedValue(new Error("offline"));
    await act(() => queryClient.refetchQueries()); // a background reload, not the banner retry
    await waitFor(() => expect(result.current.refreshFailed).toBe(true));
    expect(result.current.figuresOf("v1").state.status).toBe("ready");

    listMock.mockResolvedValue(server);
    await act(() => result.current.retryFailed());
    await waitFor(() => expect(result.current.refreshFailed).toBe(false));
  });

  it("does not flag a card that never loaded, its own error handles that", async () => {
    listMock.mockRejectedValue(new Error("offline"));
    const { result } = await renderHook(() => useVehicleFigures(vehicles), { wrapper });
    await waitFor(() => expect(result.current.figuresOf("v1").state.status).toBe("error"));
    expect(result.current.refreshFailed).toBe(false);
  });

  it("is loading until the refuelings arrive, without a flag or a retry target", async () => {
    listMock.mockReturnValue(new Promise(() => {}));
    const { result } = await renderHook(() => useVehicleFigures(vehicles), { wrapper });
    expect(result.current.figuresOf("v1").state).toEqual({ status: "loading" });
    expect(result.current.refreshFailed).toBe(false);
  });

  it("shows an error for a card without data, and its retry loads the figures", async () => {
    listMock.mockRejectedValue(new Error("offline"));
    const { result } = await renderHook(() => useVehicleFigures(vehicles), { wrapper });
    await waitFor(() => expect(result.current.figuresOf("v1").state.status).toBe("error"));

    listMock.mockResolvedValue(server);
    await act(() => result.current.figuresOf("v1").retry());
    await waitFor(() => expect(result.current.figuresOf("v1").state.status).toBe("ready"));
  });

  it("keeps the other card ready when one card fails", async () => {
    const second: Vehicle = { ...vehicle, id: "v2", name: "Polo" };
    listMock.mockImplementation((id) =>
      id === "v2" ? Promise.reject(new Error("offline")) : Promise.resolve(server),
    );
    const { result } = await renderHook(() => useVehicleFigures([vehicle, second]), { wrapper });
    await waitFor(() => expect(result.current.figuresOf("v2").state.status).toBe("error"));
    expect(result.current.figuresOf("v1").state.status).toBe("ready");
  });
});
