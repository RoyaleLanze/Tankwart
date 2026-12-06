// The link that opens a map app with a station as the destination (#102).

/** A point on the map; the same shape as `Coordinates` of the feature types. */
type MapPoint = { lat: number; lng: number };

/**
 * A `geo:` URI, which Android hands to the map app the user has installed. `q` with a label
 * puts a marked point with the station name; from there the app offers the route. The label
 * sits in parentheses, so parentheses inside the name would end it too early and are dropped.
 */
export function stationRouteUrl(point: MapPoint, stationName: string): string {
  const label = encodeURIComponent(stationName.replace(/[()]/g, " ").trim());
  return `geo:0,0?q=${point.lat},${point.lng}(${label})`;
}
