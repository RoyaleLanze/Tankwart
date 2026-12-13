import { clusterByDistance, haversineKm, SAME_PLACE_MAX_KM } from "./placeClusters";

const point = (lat: number) => ({ lat, lng: 10 });
/** One-dimensional distance in km, so the limit can be hit exactly. */
const lineKm = (a: { lat: number }, b: { lat: number }) => Math.abs(a.lat - b.lat);

describe("haversineKm", () => {
  it("is 0 for the same point", () => {
    expect(haversineKm(point(50), point(50))).toBe(0);
  });

  it("measures Berlin to Hamburg at about 255 km", () => {
    const km = haversineKm({ lat: 52.52, lng: 13.405 }, { lat: 53.551, lng: 9.994 });
    expect(km).toBeGreaterThan(250);
    expect(km).toBeLessThan(260);
  });
});

describe("clusterByDistance", () => {
  it("returns no cluster for no points", () => {
    expect(clusterByDistance([])).toEqual([]);
  });

  it("treats a distance exactly on the limit as apart", () => {
    const limit = SAME_PLACE_MAX_KM;
    expect(clusterByDistance([point(0), point(limit)], limit, lineKm)).toHaveLength(2);
    expect(clusterByDistance([point(0), point(limit - 0.01)], limit, lineKm)).toHaveLength(1);
  });

  it("joins a chain whose ends are far apart", () => {
    const chain = [point(0), point(8), point(16)];
    expect(clusterByDistance(chain, SAME_PLACE_MAX_KM, lineKm)).toHaveLength(1);
  });

  it("joins two clusters when a later point bridges them", () => {
    const points = [point(0), point(16), point(8)];
    expect(clusterByDistance(points, SAME_PLACE_MAX_KM, lineKm)).toHaveLength(1);
  });
});
