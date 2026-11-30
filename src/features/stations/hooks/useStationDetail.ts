import { useQuery } from "@tanstack/react-query";

import { fetchStationDetail, type StationsError } from "../api/stationsApi";
import type { StationDetail } from "../types";

/** The prices function caches a station for 5 minutes; asking earlier would only get the same answer. */
const DETAIL_STALE_TIME_MS = 5 * 60 * 1000;

/** Not under STATIONS_KEY: a new search position clears the lists, the details stay valid. */
export const STATION_DETAIL_KEY = "station-detail";

/**
 * One station with prices and opening times (M11). Opening the screen is the user action that
 * asks for them: it loads, or reloads if the cached answer is stale or the last request failed.
 * A failed request is not retried on its own and nothing refetches on focus or reconnect: every
 * request counts against the rate limit (M9). `refetch()` is the retry button.
 */
export function useStationDetail(stationId: string) {
  return useQuery<StationDetail, StationsError>({
    queryKey: [STATION_DETAIL_KEY, stationId],
    queryFn: () => fetchStationDetail(stationId),
    staleTime: DETAIL_STALE_TIME_MS,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}
