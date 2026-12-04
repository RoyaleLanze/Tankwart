import type { StoredPrices } from "../types";
import type { StationsView } from "./stationsView";
import { needsStoredPrices, withStoredPrices } from "./storedPricesView";

const order = { fuelType: "e10", sortOrder: "price" } as const;
const station = (id: string, e10: number) => ({
  id,
  name: id,
  brand: null,
  street: null,
  houseNumber: null,
  place: null,
  isOpen: true,
  distanceMeters: 1000,
  pricesTenthCents: { e5: null, e10, diesel: null },
});
const stored: StoredPrices = {
  list: { stations: [station("dear", 1899), station("cheap", 1699)], fetchedAt: new Date(0) },
  origin: { placeLabel: "Dortmund", radiusKm: 5 },
};
const error: StationsView = { kind: "error", code: "network" };

describe("withStoredPrices", () => {
  it("shows the stored list, sorted for the chosen fuel, when the search failed", () => {
    const view = withStoredPrices(error, stored, order);
    expect(view.kind).toBe("storedList");
    if (view.kind !== "storedList") return;
    expect(view.list.stations.map((s) => s.id)).toEqual(["cheap", "dear"]);
    expect(view.list.fetchedAt).toBe(stored.list.fetchedAt);
    expect(view.origin).toEqual(stored.origin);
    expect(view.refreshing).toBe(false);
  });

  it("keeps the stored list with refreshing while its retry loads", () => {
    const view = withStoredPrices({ kind: "loading" }, stored, order);
    expect(view).toMatchObject({ kind: "storedList", refreshing: true });
    if (view.kind !== "storedList") return;
    expect(view.list.stations.map((s) => s.id)).toEqual(["cheap", "dear"]);
  });

  it("keeps the stored list when locating gives no fix, other problems stay as they are", () => {
    const unavailable: StationsView = {
      kind: "locationProblem",
      problem: "unavailable",
      canAskAgain: true,
    };
    expect(withStoredPrices(unavailable, stored, order)).toMatchObject({
      kind: "storedList",
      refreshing: false,
    });
    const denied: StationsView = { kind: "locationProblem", problem: "denied", canAskAgain: true };
    expect(withStoredPrices(denied, stored, order)).toBe(denied);
  });

  it("keeps loading without a stored list", () => {
    const view: StationsView = { kind: "loading" };
    expect(withStoredPrices(view, null, order)).toBe(view);
  });

  it.each(["network", "unknown", "upstreamUnavailable", "rateLimited", "internalError"] as const)(
    "also shows it for the error %s",
    (code) => {
      expect(withStoredPrices({ kind: "error", code }, stored, order).kind).toBe("storedList");
    },
  );

  it.each(["unauthorized", "outsideGermany", "invalidInput", "missingApiKey"] as const)(
    "shows the error %s as it is",
    (code) => {
      const view: StationsView = { kind: "error", code };
      expect(withStoredPrices(view, stored, order)).toBe(view);
    },
  );

  it("keeps the error without a stored list", () => {
    expect(withStoredPrices(error, null, order)).toBe(error);
  });

  it.each<StationsView>([
    { kind: "locationProblem", problem: "denied", canAskAgain: false },
    { kind: "idle" },
    { kind: "empty", fetchedAt: new Date(0), refreshing: false, refreshFailed: false },
    {
      kind: "list",
      list: { stations: [station("now", 1749)], fetchedAt: new Date(1) },
      highlight: null,
      fromPlace: false,
      refreshing: false,
      refreshFailed: true,
    },
  ])("leaves the state %j alone", (view) => {
    expect(withStoredPrices(view, stored, order)).toBe(view);
  });
});

describe("needsStoredPrices", () => {
  it("reads the stored list for a failed search", () => {
    expect(needsStoredPrices(error, false)).toBe(true);
  });

  it("reads it while the retry of a shown failure loads, but not for a plain load", () => {
    expect(needsStoredPrices({ kind: "loading" }, true)).toBe(true);
    expect(needsStoredPrices({ kind: "loading" }, false)).toBe(false);
  });

  it("reads it when a pull on the stored list finds no fix, but only with a shown failure", () => {
    const view: StationsView = {
      kind: "locationProblem",
      problem: "unavailable",
      canAskAgain: true,
    };
    expect(needsStoredPrices(view, true)).toBe(true);
    expect(needsStoredPrices(view, false)).toBe(false);
  });

  it.each<StationsView>([
    { kind: "idle" },
    { kind: "locating" },
    { kind: "locationProblem", problem: "denied", canAskAgain: false },
    { kind: "empty", fetchedAt: new Date(0), refreshing: false, refreshFailed: true },
    {
      kind: "list",
      list: { stations: [station("now", 1749)], fetchedAt: new Date(1) },
      highlight: null,
      fromPlace: false,
      refreshing: false,
      refreshFailed: true,
    },
  ])("ignores the state %j even with a shown failure", (view) => {
    expect(needsStoredPrices(view, true)).toBe(false);
  });
});
