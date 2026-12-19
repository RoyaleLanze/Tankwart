import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react-native";
import { createElement, type ReactNode } from "react";

import { setActiveVehicleId } from "../api/profileApi";
import { ACTIVE_VEHICLE_ID_KEY, useSetActiveVehicle } from "./useActiveVehicle";

// Factory mock: automocking would load the Supabase client.
jest.mock("../api/profileApi", () => ({
  getActiveVehicleId: jest.fn(),
  setActiveVehicleId: jest.fn(),
}));
// useVehicles is imported by useActiveVehicle but not used by useSetActiveVehicle.
jest.mock("./useVehicles", () => ({ useVehicles: jest.fn() }));

const setMock = jest.mocked(setActiveVehicleId);

let queryClient: QueryClient;
const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(QueryClientProvider, { client: queryClient }, children);

beforeEach(() => {
  setMock.mockReset();
  queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  queryClient.setQueryData(ACTIVE_VEHICLE_ID_KEY, "v1");
});

afterEach(() => queryClient.clear());

describe("useSetActiveVehicle", () => {
  it("switches the cached choice before the save is done", async () => {
    setMock.mockReturnValue(new Promise(() => undefined));
    const { result } = await renderHook(() => useSetActiveVehicle(), { wrapper });
    await act(async () => result.current.mutate("v2"));
    expect(queryClient.getQueryData(ACTIVE_VEHICLE_ID_KEY)).toBe("v2");
  });

  it("puts the previous choice back if saving fails", async () => {
    setMock.mockRejectedValue(new Error("offline"));
    const { result } = await renderHook(() => useSetActiveVehicle(), { wrapper });
    await act(() => result.current.mutateAsync("v2").catch(() => undefined));
    expect(queryClient.getQueryData(ACTIVE_VEHICLE_ID_KEY)).toBe("v1");
  });
});
