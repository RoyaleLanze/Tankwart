import { nearestStationWithin } from "./nearestStation";

const at = (id: string, distanceMeters: number) => ({ id, distanceMeters });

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
