import { QueryClient } from "@tanstack/react-query";

import { searchStations } from "../api/stationsApi";
import type { StationList } from "../types";
import { refetchStations, STATIONS_KEY, stationsKey } from "./useStations";

// The api module creates the Supabase client on import; stationsKey does not need it.
jest.mock("../api/stationsApi", () => ({ searchStations: jest.fn() }));

const POSITION = { lat: 51.5136, lng: 7.4653 };

describe("stationsKey", () => {
  it("is the bare prefix without a search", () => {
    expect(stationsKey(null)).toEqual(STATIONS_KEY);
  });

  it("is equal for the same position and radius", () => {
    const first = stationsKey({ position: { ...POSITION }, radiusKm: 5 });
    const second = stationsKey({ position: { ...POSITION }, radiusKm: 5 });
    expect(first).toEqual(second);
  });

  it.each([
    ["radius", { position: POSITION, radiusKm: 10 as const }],
    ["latitude", { position: { lat: 51.6, lng: POSITION.lng }, radiusKm: 5 as const }],
    ["longitude", { position: { lat: POSITION.lat, lng: 7.5 }, radiusKm: 5 as const }],
  ])("differs when the %s differs", (_name, other) => {
    expect(stationsKey(other)).not.toEqual(stationsKey({ position: POSITION, radiusKm: 5 }));
  });

  it("starts every key with the stations prefix", () => {
    const key = stationsKey({ position: POSITION, radiusKm: 5 });
    expect(key.slice(0, STATIONS_KEY.length)).toEqual(STATIONS_KEY);
  });
});

describe("refetchStations", () => {
  const SEARCH = { position: POSITION, radiusKm: 5 as const };
  const list = (hour: number): StationList => ({
    stations: [],
    fetchedAt: new Date(2026, 10, 30, hour),
  });
  const searchMock = jest.mocked(searchStations);
  const client = new QueryClient();

  afterEach(() => {
    client.clear();
    searchMock.mockReset();
  });

  it("requests again although the cached list is never stale", async () => {
    client.setQueryData(stationsKey(SEARCH), list(9));
    searchMock.mockResolvedValue(list(10));

    await refetchStations(client, SEARCH);

    expect(searchMock).toHaveBeenCalledWith(SEARCH);
    expect(client.getQueryData(stationsKey(SEARCH))).toEqual(list(10));
  });

  it("keeps the old list when the request fails, and rejects", async () => {
    client.setQueryData(stationsKey(SEARCH), list(9));
    searchMock.mockRejectedValue(new Error("network"));

    await expect(refetchStations(client, SEARCH)).rejects.toThrow("network");

    expect(client.getQueryData(stationsKey(SEARCH))).toEqual(list(9));
  });
});
