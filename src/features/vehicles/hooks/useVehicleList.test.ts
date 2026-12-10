import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { createElement, type ReactNode } from "react";

import { listRefuelings } from "@/features/refuelings/api/refuelingsApi";

import { listVehicles } from "../api/vehiclesApi";
import type { Vehicle } from "../types";
import { useVehicleList } from "./useVehicleList";

jest.mock("../api/vehiclesApi", () => ({ listVehicles: jest.fn() }));
jest.mock("@/features/refuelings/api/refuelingsApi", () => ({ listRefuelings: jest.fn() }));
jest.mock("@/features/auth/hooks/sessionContext", () => ({ useUserId: () => "u1" }));
jest.mock("@/features/auth/api/authApi", () => ({ loadUserId: jest.fn() }));
const listVehiclesMock = jest.mocked(listVehicles);
const listRefuelingsMock = jest.mocked(listRefuelings);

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

let queryClient: QueryClient;
const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(QueryClientProvider, { client: queryClient }, children);

/** Renders the hook and waits until the list and the card of v1 are loaded. */
async function renderLoaded() {
  const { result } = await renderHook(() => useVehicleList(), { wrapper });
  await waitFor(() => expect(result.current.figuresOf("v1").state.status).toBe("ready"));
  return result;
}

beforeEach(() => {
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  listVehiclesMock.mockReset().mockResolvedValue([vehicle]);
  listRefuelingsMock.mockReset().mockResolvedValue([]);
});

afterEach(() => queryClient.clear());

describe("useVehicleList", () => {
  it("reports no failed reload and does not refetch the list on retry", async () => {
    const result = await renderLoaded();
    expect(result.current.refreshFailed).toBe(false);

    await act(() => result.current.retry());
    expect(listVehiclesMock).toHaveBeenCalledTimes(1);
  });

  it("flags a failed list reload while the vehicles are cached, and clears it on retry", async () => {
    const result = await renderLoaded();

    listVehiclesMock.mockRejectedValue(new Error("offline"));
    await act(() => queryClient.refetchQueries({ queryKey: ["vehicles"] }));
    await waitFor(() => expect(result.current.refreshFailed).toBe(true));
    expect(result.current.vehicles).toEqual([vehicle]);

    listVehiclesMock.mockResolvedValue([vehicle]);
    await act(() => result.current.retry());
    await waitFor(() => expect(result.current.refreshFailed).toBe(false));
  });

  it("retries the list and a failed card together", async () => {
    const result = await renderLoaded();

    listVehiclesMock.mockRejectedValue(new Error("offline"));
    listRefuelingsMock.mockRejectedValue(new Error("offline"));
    await act(() => queryClient.refetchQueries());
    await waitFor(() => expect(result.current.refreshFailed).toBe(true));

    listVehiclesMock.mockResolvedValue([vehicle]);
    listRefuelingsMock.mockResolvedValue([]);
    await act(() => result.current.retry());
    await waitFor(() => expect(result.current.refreshFailed).toBe(false));
    expect(listVehiclesMock).toHaveBeenCalledTimes(3);
    expect(listRefuelingsMock).toHaveBeenCalledTimes(3);
  });
});
