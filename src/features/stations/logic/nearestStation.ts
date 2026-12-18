// "Nächste Tankstelle" at the refueling form (M5): the nearest station within a small radius.

import { compareStrings } from "@/lib/compare";
import { METERS_PER_KM } from "@/lib/units";

import type { RadiusKm } from "./sortStations";

/** The suggestion only looks this far (M5); the smallest search radius the prices function knows. */
export const SUGGESTION_RADIUS_KM: RadiusKm = 2;

type Candidate = { id: string; distanceMeters: number };

/**
 * The station with the smallest distance within the radius, open or not (one can still have
 * refueled there). Equal distances go to the smaller id, so the answer does not depend on the
 * order of the list. A distance that is not a finite number >= 0 is ignored. Null if no station
 * is that close.
 */
export function nearestStationWithin<T extends Candidate>(
  stations: readonly T[],
  radiusKm: RadiusKm = SUGGESTION_RADIUS_KM,
): T | null {
  const maxMeters = radiusKm * METERS_PER_KM;
  let nearest: T | null = null;
  for (const station of stations) {
    if (!isValidDistance(station.distanceMeters) || station.distanceMeters > maxMeters) continue;
    if (!nearest || isCloser(station, nearest)) nearest = station;
  }
  return nearest;
}

function isValidDistance(meters: number): boolean {
  return Number.isFinite(meters) && meters >= 0;
}

function isCloser(a: Candidate, b: Candidate): boolean {
  if (a.distanceMeters !== b.distanceMeters) return a.distanceMeters < b.distanceMeters;
  return compareStrings(a.id, b.id) < 0;
}
