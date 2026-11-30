import type { StoredPrices } from "./priceCache";
import type { StationsView } from "./stationsView";
import { withStoredPrices } from "./storedPricesView";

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
  origin: { kind: "place", label: "Dortmund" },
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
  });

  it.each(["unknown", "upstreamUnavailable", "rateLimited"] as const)(
    "also shows it for the error %s",
    (code) => {
      expect(withStoredPrices({ kind: "error", code }, stored, order).kind).toBe("storedList");
    },
  );

  it("keeps the error without a stored list", () => {
    expect(withStoredPrices(error, null, order)).toBe(error);
  });

  it("keeps the error for a place outside Germany", () => {
    const outside: StationsView = { kind: "error", code: "outsideGermany" };
    expect(withStoredPrices(outside, stored, order)).toBe(outside);
  });

  it("never shows the stored list for a denied location", () => {
    const denied: StationsView = { kind: "locationProblem", problem: "denied", canAskAgain: false };
    expect(withStoredPrices(denied, stored, order)).toBe(denied);
  });

  it.each<StationsView>([{ kind: "idle" }, { kind: "loading" }, { kind: "empty" }])(
    "leaves the state %j alone",
    (view) => {
      expect(withStoredPrices(view, stored, order)).toBe(view);
    },
  );

  it("leaves a list on screen alone (a failed refresh keeps the current one)", () => {
    const list: StationsView = {
      kind: "list",
      list: { stations: [station("now", 1749)], fetchedAt: new Date(1) },
      highlight: null,
      fromPlace: false,
      refreshing: false,
      refreshFailed: true,
    };
    expect(withStoredPrices(list, stored, order)).toBe(list);
  });
});
