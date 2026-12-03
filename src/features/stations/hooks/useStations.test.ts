import { QueryClient, QueryObserver } from "@tanstack/react-query";

import { searchStations } from "../api/stationsApi";
import type { StationList } from "../types";
import { NO_AUTOMATIC_REQUESTS, refetchStations, STATIONS_KEY, stationsKey } from "./useStations";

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

describe("a pull to a new position against a real query cache", () => {
  const OLD = { position: POSITION, radiusKm: 5 as const };
  const NEW = { position: { lat: 52.5, lng: 13.4 }, radiusKm: 5 as const };
  const list = (hour: number): StationList => ({
    stations: [],
    fetchedAt: new Date(2026, 10, 30, hour),
  });
  const searchMock = jest.mocked(searchStations);
  const client = new QueryClient();
  let unsubscribe: () => void;

  /** The observer plays useQuery: it moves to the new key once the screen renders the new position. */
  function observe(search: typeof OLD) {
    return new QueryObserver<StationList>(client, {
      queryKey: stationsKey(search),
      queryFn: () => searchStations(search),
      ...NO_AUTOMATIC_REQUESTS,
    });
  }

  function startOnOldPosition() {
    client.setQueryData(stationsKey(OLD), list(9));
    const observer = observe(OLD);
    unsubscribe = observer.subscribe(() => undefined);
    return observer;
  }

  afterEach(() => {
    unsubscribe();
    client.clear();
    searchMock.mockReset();
  });

  it.each(["the pull asks first", "the screen renders the new position first"])(
    "sends exactly one request (M9 rate limit) when %s",
    async (order) => {
      searchMock.mockResolvedValue(list(10));
      const observer = startOnOldPosition();

      if (order === "the pull asks first") {
        const pull = refetchStations(client, NEW);
        observer.setOptions(observe(NEW).options);
        await pull;
      } else {
        observer.setOptions(observe(NEW).options);
        await refetchStations(client, NEW);
      }

      expect(searchMock).toHaveBeenCalledTimes(1);
      expect(observer.getCurrentResult().data).toEqual(list(10));
    },
  );

  it("leaves the new position without data and the old list in the cache when the request fails", async () => {
    searchMock.mockRejectedValue(new Error("network"));
    const observer = startOnOldPosition();

    const pull = refetchStations(client, NEW).catch(() => undefined);
    observer.setOptions(observe(NEW).options);
    await pull;

    const result = observer.getCurrentResult();
    expect(searchMock).toHaveBeenCalledTimes(1);
    // The hook shows the list from before the pull while the new position has none.
    expect(result.data).toBeUndefined();
    expect(result.isError).toBe(true);
    expect(client.getQueryData(stationsKey(OLD))).toEqual(list(9));
  });
});

describe("refetchStations next to the screen's observer (staleTime: Infinity)", () => {
  const SEARCH = { position: POSITION, radiusKm: 5 as const };
  const list = (hour: number): StationList => ({
    stations: [],
    fetchedAt: new Date(2026, 10, 30, hour),
  });
  const searchMock = jest.mocked(searchStations);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  let unsubscribe: () => void;

  function subscribe() {
    const observer = new QueryObserver<StationList>(client, {
      queryKey: stationsKey(SEARCH),
      queryFn: () => searchStations(SEARCH),
      ...NO_AUTOMATIC_REQUESTS,
    });
    unsubscribe = observer.subscribe(() => undefined);
    return observer;
  }

  /** A request that stays open until the test answers it. */
  function openRequest() {
    let answer: (value: StationList) => void = () => undefined;
    searchMock.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    return (value: StationList) => answer(value);
  }

  afterEach(() => {
    unsubscribe();
    client.clear();
    searchMock.mockReset();
  });

  it("overrides the observer's never-stale list and hands the new one to it", async () => {
    client.setQueryData(stationsKey(SEARCH), list(9));
    searchMock.mockResolvedValue(list(10));
    const observer = subscribe();

    await refetchStations(client, SEARCH);

    expect(searchMock).toHaveBeenCalledTimes(1);
    expect(observer.getCurrentResult().data).toEqual(list(10));
  });

  it("joins a first load that is still running instead of sending a second request", async () => {
    const answer = openRequest();
    const observer = subscribe();
    expect(observer.getCurrentResult().isFetching).toBe(true);

    const pull = refetchStations(client, SEARCH);
    answer(list(10));
    await pull;

    expect(searchMock).toHaveBeenCalledTimes(1);
    expect(observer.getCurrentResult().data).toEqual(list(10));
  });

  it("joins a retry that is still running instead of sending a second request", async () => {
    searchMock.mockRejectedValueOnce(new Error("network"));
    const observer = subscribe();
    await observer.refetch();
    expect(observer.getCurrentResult().isError).toBe(true);
    const answer = openRequest();
    const retry = observer.refetch();
    expect(observer.getCurrentResult().isFetching).toBe(true);

    const pull = refetchStations(client, SEARCH);
    answer(list(10));
    await Promise.all([retry, pull]);

    expect(searchMock).toHaveBeenCalledTimes(2); // the failed load and the one shared request
    expect(observer.getCurrentResult().data).toEqual(list(10));
  });
});
