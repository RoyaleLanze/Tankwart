import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { createElement, type ReactNode } from "react";

import { fetchStationDetail, StationsError } from "../api/stationsApi";
import type { StationDetail } from "../types";
import { useStationDetail } from "./useStationDetail";

// Only the request is replaced; StationsError stays real. The Supabase client is not created.
jest.mock("@/lib/supabase", () => ({ supabase: {} }));
jest.mock("../api/stationsApi", () => ({
  ...jest.requireActual("../api/stationsApi"),
  fetchStationDetail: jest.fn(),
}));
const fetchMock = jest.mocked(fetchStationDetail);

const MINUTE_MS = 60 * 1000;
const KEY = ["station-detail", "s1"];
const STATION: StationDetail = {
  id: "s1",
  name: "Aral",
  brand: null,
  street: null,
  houseNumber: null,
  place: null,
  isOpen: true,
  coordinates: { lat: 48.78, lng: 9.18 },
  pricesTenthCents: { e5: null, e10: 1729, diesel: null },
  openingTimes: [],
  overrides: [],
  wholeDay: false,
  fetchedAt: new Date(0),
};

// The client keeps its default retries (3), so a single call proves the hook turns retrying off.
let queryClient: QueryClient;
const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(QueryClientProvider, { client: queryClient }, children);

beforeEach(() => {
  queryClient = new QueryClient();
  fetchMock.mockReset();
});

afterEach(() => queryClient.clear());

describe("useStationDetail", () => {
  it("is loading first, then gives the station", async () => {
    fetchMock.mockResolvedValue(STATION);
    const { result } = await renderHook(() => useStationDetail("s1"), { wrapper });

    expect(result.current.isPending).toBe(true);
    await waitFor(() => expect(result.current.data).toEqual(STATION));
    expect(fetchMock).toHaveBeenCalledWith("s1");
  });

  it("stores the answer under the id of the station", async () => {
    fetchMock.mockResolvedValue(STATION);
    const { result } = await renderHook(() => useStationDetail("s1"), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(queryClient.getQueryData(KEY)).toEqual(STATION);
  });

  it("asks again for another station", async () => {
    fetchMock.mockImplementation(async (id) => ({ ...STATION, id }));
    const { result, rerender } = await renderHook((id: string) => useStationDetail(id), {
      wrapper,
      initialProps: "s1",
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    await rerender("s2");

    await waitFor(() => expect(result.current.data?.id).toBe("s2"));
    expect(fetchMock).toHaveBeenLastCalledWith("s2");
  });

  it("reports the error and does not retry on its own", async () => {
    fetchMock.mockRejectedValue(new StationsError("network"));
    const { result } = await renderHook(() => useStationDetail("s1"), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toMatchObject({ code: "network" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("requests again with refetch after a failure", async () => {
    fetchMock.mockRejectedValueOnce(new StationsError("network")).mockResolvedValueOnce(STATION);
    const { result } = await renderHook(() => useStationDetail("s1"), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));

    await act(async () => {
      await result.current.refetch();
    });

    await waitFor(() => expect(result.current.data).toEqual(STATION));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("reloads on opening if the cached answer is older than 5 minutes", async () => {
    fetchMock.mockResolvedValue({ ...STATION, name: "Shell" });
    queryClient.setQueryData(KEY, STATION, { updatedAt: Date.now() - 5 * MINUTE_MS - 1000 });

    const { result } = await renderHook(() => useStationDetail("s1"), { wrapper });

    await waitFor(() => expect(result.current.data?.name).toBe("Shell"));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("shows a cached answer younger than 5 minutes without a request", async () => {
    queryClient.setQueryData(KEY, STATION, { updatedAt: Date.now() - 5 * MINUTE_MS + 5000 });

    const { result } = await renderHook(() => useStationDetail("s1"), { wrapper });

    expect(result.current.data).toEqual(STATION);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
