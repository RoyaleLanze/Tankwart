import { sortChronologically, type ConsumptionInput } from "./consumption";
import type { StationLink } from "./prefill";

/** How many recent stations the form offers as quick picks. */
export const MAX_RECENT_STATIONS = 3;

export type StationRefueling = ConsumptionInput & {
  stationId: string | null;
  stationName: string;
  stationAddress: string | null;
};

/** Compares station names as the user sees them: case and spacing do not make a new station. */
export function nameKey(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

/**
 * The stations of the latest refuelings, newest first, each station once (by name, the one the
 * form shows), at most `MAX_RECENT_STATIONS`. Blank names and the station named `current` (what
 * the field holds right now) are left out. Id and address come from the newest refueling of that
 * station, in the shape the form stores them.
 */
export function recentStations(
  refuelings: readonly StationRefueling[],
  current: string,
): StationLink[] {
  const seen = new Set([nameKey(current)]);
  const result: StationLink[] = [];
  for (const refueling of sortChronologically(refuelings).reverse()) {
    const key = nameKey(refueling.stationName);
    if (key === "" || seen.has(key)) continue;
    seen.add(key);
    result.push({
      stationId: refueling.stationId,
      stationName: refueling.stationName.trim(),
      stationAddress: refueling.stationAddress ?? "",
    });
    if (result.length === MAX_RECENT_STATIONS) break;
  }
  return result;
}
