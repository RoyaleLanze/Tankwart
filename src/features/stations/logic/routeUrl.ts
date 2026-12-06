// The link that opens a map app with a station as the destination (#102).

import type { Coordinates } from "../types";

/**
 * A `geo:` URI, which Android hands to the map app the user has installed. `q` with a label
 * puts a marked point with the station name; from there the app offers the route. The label
 * sits in parentheses, so parentheses inside the name would end it too early and are dropped.
 */
export function stationRouteUrl(point: Coordinates, stationName: string): string {
  const label = encodeURIComponent(stationName.replace(/[()]/g, " ").trim());
  return `geo:0,0?q=${point.lat},${point.lng}(${label})`;
}
