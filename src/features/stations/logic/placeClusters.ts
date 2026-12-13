// Splits the postcodes of one place name into areas that belong together (#191). Pure.

const EARTH_RADIUS_KM = 6371;
const DEGREES_PER_HALF_TURN = 180;

/**
 * Two postcodes closer than this count as the same place. From the GeoNames list (ADR 0018):
 * at 10 km no city falls apart (Bottrop still does at 9 km) and the villages of the same name
 * in one Kreis split (Bülow, Stralendorf, Ahlbeck, ...); larger values would only keep more.
 */
export const SAME_PLACE_MAX_KM = 10;

export type GeoPoint = { lat: number; lng: number };
export type DistanceKm = (a: GeoPoint, b: GeoPoint) => number;

const toRadians = (degrees: number) => (degrees * Math.PI) / DEGREES_PER_HALF_TURN;

/** Great-circle distance in km. */
export const haversineKm: DistanceKm = (a, b) => {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
};

/**
 * Connected groups: a point joins a group if it is closer than `maxKm` to any member, so a
 * chain of near points (a big city with many postcodes) stays one group. Cluster and member
 * order are not specified.
 */
export function clusterByDistance<T extends GeoPoint>(
  points: readonly T[],
  maxKm: number = SAME_PLACE_MAX_KM,
  distanceKm: DistanceKm = haversineKm,
): T[][] {
  const clusters: T[][] = [];
  for (const point of points) {
    const near = clusters.filter((c) => c.some((member) => distanceKm(member, point) < maxKm));
    const merged = [point, ...near.flat()];
    near.forEach((c) => clusters.splice(clusters.indexOf(c), 1));
    clusters.push(merged);
  }
  return clusters;
}
