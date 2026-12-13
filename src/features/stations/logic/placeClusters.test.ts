import { clusterByDistance, haversineKm, SAME_PLACE_MAX_KM, type GeoPoint } from "./placeClusters";

const point = (lat: number) => ({ lat, lng: 10 });
/** One-dimensional distance in km, so the limit can be hit exactly. */
const lineKm = (a: { lat: number }, b: { lat: number }) => Math.abs(a.lat - b.lat);

describe("haversineKm", () => {
  it("is 0 for the same point", () => {
    expect(haversineKm(point(50), point(50))).toBe(0);
  });

  it("is symmetric", () => {
    const a = { lat: 52.52, lng: 13.405 };
    const b = { lat: 53.551, lng: 9.994 };
    expect(haversineKm(a, b)).toBeCloseTo(haversineKm(b, a), 9);
  });

  it("measures 0.09 degrees of latitude as about 10 km", () => {
    expect(haversineKm(point(53), point(53.09))).toBeCloseTo(10, 0);
  });

  it("measures Berlin to Hamburg at about 255 km", () => {
    const km = haversineKm({ lat: 52.52, lng: 13.405 }, { lat: 53.551, lng: 9.994 });
    expect(km).toBeGreaterThan(250);
    expect(km).toBeLessThan(260);
  });
});

const lats = (clusters: { lat: number }[][]) =>
  clusters.map((c) => c.map((p) => p.lat).sort((a, b) => a - b)).sort((a, b) => a[0] - b[0]);
const cluster = (points: GeoPoint[]) => clusterByDistance(points, SAME_PLACE_MAX_KM, lineKm);

describe("clusterByDistance", () => {
  it("returns no cluster for no points", () => {
    expect(clusterByDistance([])).toEqual([]);
  });

  it("returns one cluster for one point", () => {
    const p = point(1);
    expect(clusterByDistance([p])).toEqual([[p]]);
  });

  it("joins two points with identical coordinates", () => {
    expect(clusterByDistance([point(1), point(1)])).toHaveLength(1);
  });

  it("treats a distance exactly on the limit as apart", () => {
    const limit = SAME_PLACE_MAX_KM;
    expect(lats(clusterByDistance([point(0), point(limit)], limit, lineKm))).toEqual([
      [0],
      [limit],
    ]);
    expect(clusterByDistance([point(0), point(limit - 0.01)], limit, lineKm)).toHaveLength(1);
  });

  it("joins a chain whose ends are far apart", () => {
    expect(lats(cluster([point(0), point(8), point(16)]))).toEqual([[0, 8, 16]]);
  });

  it("joins two clusters when a later point bridges them", () => {
    expect(lats(cluster([point(0), point(16), point(8)]))).toEqual([[0, 8, 16]]);
  });

  it("leaves a third cluster apart when a point bridges only two", () => {
    expect(lats(cluster([point(0), point(16), point(100), point(8)]))).toEqual([[0, 8, 16], [100]]);
  });
});
