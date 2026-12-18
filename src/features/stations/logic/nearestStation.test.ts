import type { Station } from "../types";
import { nearestStationWithin } from "./nearestStation";

const at = (id: string, distanceMeters: number) => ({ id, distanceMeters });

const permutations = <T>(items: T[]): T[][] =>
  items.length <= 1
    ? [items]
    : items.flatMap((item, i) =>
        permutations([...items.slice(0, i), ...items.slice(i + 1)]).map((rest) => [item, ...rest]),
      );

const station = (id: string, distanceMeters: number, isOpen: boolean): Station => ({
  id,
  name: `Station ${id}`,
  brand: null,
  street: null,
  houseNumber: null,
  place: null,
  isOpen,
  distanceMeters,
  pricesTenthCents: { e5: 1799, e10: 1739, diesel: 1699 },
});

describe("nearestStationWithin", () => {
  it("returns null for an empty list", () => {
    expect(nearestStationWithin([])).toBeNull();
  });

  it("picks the smallest distance regardless of the order", () => {
    const stations = [at("a", 900), at("b", 300), at("c", 1500)];
    expect(nearestStationWithin(stations)?.id).toBe("b");
    expect(nearestStationWithin([...stations].reverse())?.id).toBe("b");
  });

  it("breaks a tie with the smaller id", () => {
    expect(nearestStationWithin([at("b", 500), at("a", 500)])?.id).toBe("a");
    expect(nearestStationWithin([at("a", 500), at("b", 500)])?.id).toBe("a");
  });

  it("breaks a three-way tie with the smallest id in every order", () => {
    const orders = permutations(["b", "c", "a"]);
    expect(orders).toHaveLength(6);
    for (const order of orders) {
      expect(nearestStationWithin(order.map((id) => at(id, 500)))?.id).toBe("a");
    }
  });

  it("ties by code unit, so digits come before uppercase, underscore and lowercase", () => {
    const ids = ["a", "B", "_", "10", "9"];
    expect(nearestStationWithin(ids.map((id) => at(id, 100)))?.id).toBe("10");
  });

  it("does not change the order of the given list", () => {
    const stations = [at("c", 900), at("a", 300), at("b", 300)];
    const copy = stations.map((s) => ({ ...s }));
    nearestStationWithin(stations);
    expect(stations).toEqual(copy);
  });

  it("returns the very object of the list, not a copy", () => {
    const stations = [station("a", 700, true), station("b", 200, true)];
    expect(nearestStationWithin(stations)).toBe(stations[1]);
  });

  it("prefers a closer closed station over a farther open one", () => {
    const closed = station("closed", 300, false);
    const open = station("open", 900, true);
    expect(nearestStationWithin([open, closed])).toBe(closed);
  });

  it("ignores stations beyond 2 km but accepts exactly 2 km", () => {
    expect(nearestStationWithin([at("far", 2001)])).toBeNull();
    expect(nearestStationWithin([at("edge", 2000), at("far", 2001)])?.id).toBe("edge");
  });

  it("uses the given radius", () => {
    expect(nearestStationWithin([at("a", 3000)], 5)?.id).toBe("a");
  });

  it("ignores NaN and negative distances", () => {
    const invalid = [at("nan", Number.NaN), at("neg", -5)];
    expect(nearestStationWithin([...invalid, at("ok", 800)])?.id).toBe("ok");
    expect(nearestStationWithin(invalid)).toBeNull();
  });
});
