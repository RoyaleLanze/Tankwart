import type { StationList } from "../types";
import type { LocationResult } from "./locationResult";
import { toStationsView, type StationsViewInput } from "./stationsView";

const LOCATED: LocationResult = {
  kind: "located",
  position: { lat: 51.5136, lng: 7.4653 },
  approximate: false,
};

function listOf(count: number): StationList {
  const station = {
    id: "s",
    name: "Station",
    brand: null,
    street: null,
    houseNumber: null,
    place: null,
    isOpen: true,
    distanceMeters: 1000,
    pricesTenthCents: { e5: null, e10: 1749, diesel: null },
  };
  return { stations: Array.from({ length: count }, () => station), fetchedAt: new Date(0) };
}

function input(overrides: Partial<StationsViewInput> = {}): StationsViewInput {
  return {
    isLocating: false,
    location: LOCATED,
    prices: { isFetching: false, errorCode: null, list: null },
    ...overrides,
  };
}

describe("toStationsView", () => {
  it("is idle before the first tap", () => {
    expect(toStationsView(input({ location: undefined }))).toEqual({ kind: "idle" });
  });

  it("shows locating while the device is located, also over an older result", () => {
    expect(toStationsView(input({ isLocating: true, location: undefined }))).toEqual({
      kind: "locating",
    });
    expect(toStationsView(input({ isLocating: true }))).toEqual({ kind: "locating" });
  });

  it.each(["denied", "unavailable", "permissionError"] as const)(
    "reports the location problem %s",
    (problem) => {
      const location: LocationResult =
        problem === "denied" ? { kind: "denied", canAskAgain: true } : { kind: problem };
      expect(toStationsView(input({ location }))).toEqual({
        kind: "locationProblem",
        problem,
        canAskAgain: true,
      });
    },
  );

  it("carries canAskAgain false of a denied permission, so the screen can point to the settings", () => {
    const location: LocationResult = { kind: "denied", canAskAgain: false };
    expect(toStationsView(input({ location }))).toEqual({
      kind: "locationProblem",
      problem: "denied",
      canAskAgain: false,
    });
  });

  it("is loading while the prices are requested", () => {
    const prices = { isFetching: true, errorCode: null, list: null };
    expect(toStationsView(input({ prices }))).toEqual({ kind: "loading" });
  });

  it("is loading before the request has started", () => {
    expect(toStationsView(input())).toEqual({ kind: "loading" });
  });

  it("is loading during a retry, although the last request failed", () => {
    const prices = { isFetching: true, errorCode: "network" as const, list: null };
    expect(toStationsView(input({ prices }))).toEqual({ kind: "loading" });
  });

  it("carries the code of a failed request", () => {
    const prices = { isFetching: false, errorCode: "rateLimited" as const, list: null };
    expect(toStationsView(input({ prices }))).toEqual({ kind: "error", code: "rateLimited" });
  });

  it("is empty for a list without stations", () => {
    const prices = { isFetching: false, errorCode: null, list: listOf(0) };
    expect(toStationsView(input({ prices }))).toEqual({ kind: "empty" });
  });

  it("keeps the list while it is fetched again or a refetch failed", () => {
    const fetching = { isFetching: true, errorCode: null, list: listOf(3) };
    const failed = { isFetching: false, errorCode: "network" as const, list: listOf(3) };
    expect(toStationsView(input({ prices: fetching }))).toEqual({
      kind: "list",
      list: fetching.list,
    });
    expect(toStationsView(input({ prices: failed }))).toEqual({ kind: "list", list: failed.list });
  });
});
