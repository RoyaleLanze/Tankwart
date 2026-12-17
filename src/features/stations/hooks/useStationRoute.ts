import { useCallback, useState } from "react";
import { Linking } from "react-native";

import { stationRouteUrl } from "../logic/routeUrl";
import type { StationDetail } from "../types";

/**
 * Opens the map app with the station as destination (#102). If no app can handle the link
 * (`openURL` rejects) or the link cannot be built (`encodeURIComponent` throws on a broken
 * name), `failed` is true until the message is dismissed or the user tries again.
 */
export function useStationRoute(station: StationDetail | undefined) {
  const [failed, setFailed] = useState(false);

  const open = useCallback(() => {
    if (!station?.coordinates) return;
    const { coordinates, name } = station;
    setFailed(false);
    // Inside the promise chain, so a throw while building the URL ends in `failed` as well.
    Promise.resolve()
      .then(() => Linking.openURL(stationRouteUrl(coordinates, name)))
      .catch(() => setFailed(true));
  }, [station]);

  const dismissFailure = useCallback(() => setFailed(false), []);
  return { open, failed, dismissFailure };
}
