import { useRef, useState } from "react";

import { searchStations, StationsError } from "../api/stationsApi";
import { nearestStationWithin, SUGGESTION_RADIUS_KM } from "../logic/nearestStation";
import type { StationsErrorCode } from "../logic/pricesErrors";
import type { StationSuggestion } from "../logic/stationSuggestion";
import { useCurrentPosition } from "./useCurrentPosition";

/**
 * "Nächste Tankstelle" (M5): locates the device, asks the prices within 2 km and returns the
 * nearest station. Both steps only start with `suggest()`, i.e. on a tap (M9). The position
 * is used for this one request and not kept. `suggest` never throws; a second call while one
 * runs resolves with undefined. No cache: the answer is wanted for where the user stands now.
 */
export function useStationSuggestion() {
  const { locateAsync } = useCurrentPosition();
  const [isSuggesting, setIsSuggesting] = useState(false);
  // A ref next to the state: two quick taps in one frame must not both start.
  const running = useRef(false);

  async function suggest(): Promise<StationSuggestion | undefined> {
    if (running.current) return undefined;
    running.current = true;
    setIsSuggesting(true);
    try {
      return await findNearest(locateAsync);
    } finally {
      running.current = false;
      setIsSuggesting(false);
    }
  }

  return { suggest, isSuggesting };
}

async function findNearest(
  locate: ReturnType<typeof useCurrentPosition>["locateAsync"],
): Promise<StationSuggestion> {
  const location = await locate();
  // undefined: a locate of the position hook is already running, which this hook never starts twice.
  if (!location) return { kind: "error", code: "unknown" };
  if (location.kind !== "located") return { kind: "location", problem: location };
  try {
    const { stations } = await searchStations({
      position: location.position,
      radiusKm: SUGGESTION_RADIUS_KM,
    });
    const station = nearestStationWithin(stations);
    return station ? { kind: "found", station } : { kind: "none" };
  } catch (error) {
    return { kind: "error", code: errorCodeOf(error) };
  }
}

function errorCodeOf(error: unknown): StationsErrorCode {
  return error instanceof StationsError ? error.code : "unknown";
}
