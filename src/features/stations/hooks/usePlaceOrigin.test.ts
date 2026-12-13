import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement, type ReactNode } from "react";
import { act, renderHook, waitFor } from "@testing-library/react-native";

import { findPlaces } from "../api/places";
import { searchStations } from "../api/stationsApi";
import type { PlaceResult } from "../logic/placeSearch";
import { usePlaceOrigin } from "./usePlaceOrigin";
import { stationsKey, useStations } from "./useStations";

jest.mock("../api/places", () => ({ findPlaces: jest.fn() }));
jest.mock("../api/stationsApi", () => ({ searchStations: jest.fn() }));
jest.mock("../api/location", () => ({ locateDevice: jest.fn() }));

const ULM: PlaceResult = { label: "Ulm", lat: 48.4, lng: 9.99 };
const failedKey = stationsKey({ position: { lat: 48.4, lng: 9.99 }, radiusKm: 5 });
const okKey = stationsKey({ position: { lat: 52.5, lng: 13.4 }, radiusKm: 5 });

let queryClient: QueryClient;
afterEach(() => queryClient.clear()); // else the cache's gc timers keep Jest open

describe("usePlaceOrigin: choosing a place and the price cache", () => {
  it("drops a cached failed search, so choosing the same place searches again; keeps good lists", async () => {
    queryClient = new QueryClient();
    await queryClient
      .fetchQuery({ queryKey: failedKey, queryFn: () => Promise.reject(new Error("down")) })
      .catch(() => undefined);
    queryClient.setQueryData(okKey, { stations: [] });
    jest.mocked(findPlaces).mockReturnValue([ULM]);
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client: queryClient }, children);
    const hook = await renderHook(() => usePlaceOrigin(jest.fn(), false), { wrapper });
    expect(queryClient.getQueryState(failedKey)?.status).toBe("error");

    await act(async () => hook.result.current.placeSearch.onChoose(ULM));

    expect(queryClient.getQueryState(failedKey)).toBeUndefined();
    expect(queryClient.getQueryState(okKey)?.status).toBe("success");
    expect(hook.result.current.placeSearch.query).toBe("Ulm");
  });

  it("searches again when the observed place with a failed search is chosen once more", async () => {
    queryClient = new QueryClient();
    jest.mocked(findPlaces).mockReturnValue([ULM]);
    jest.mocked(searchStations).mockRejectedValue(new Error("down"));
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client: queryClient }, children);
    const hook = await renderHook(
      () => {
        const origin = usePlaceOrigin(jest.fn(), false);
        const position = origin.location?.kind === "located" ? origin.location.position : null;
        const stations = useStations(position && { position, radiusKm: 5 }, {
          fuelType: "e5",
          sortOrder: "price",
        });
        return { origin, stations };
      },
      { wrapper },
    );
    await act(async () => hook.result.current.origin.placeSearch.onChoose(ULM));
    await waitFor(() => expect(hook.result.current.stations.isError).toBe(true));
    expect(searchStations).toHaveBeenCalledTimes(1);

    await act(async () => hook.result.current.origin.placeSearch.onChoose(ULM));

    await waitFor(() => expect(searchStations).toHaveBeenCalledTimes(2));
  });
});
