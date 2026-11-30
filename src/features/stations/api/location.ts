import {
  Accuracy,
  getCurrentPositionAsync,
  getForegroundPermissionsAsync,
  getLastKnownPositionAsync,
  requestForegroundPermissionsAsync,
} from "expo-location";

import { withTimeout } from "@/lib/withTimeout";
import { toLocationAccess, type LocationAccess } from "../logic/locationAccess";
import { toLocationResult, type LocationResult } from "../logic/locationResult";

// Device location (ADR 0002): the only place that talks to expo-location. Foreground only; the
// permission is asked when the user starts a search, never on mount.

/** A cached position up to this old is good enough: the smallest search radius is 2 km. */
export const LAST_KNOWN_MAX_AGE_MS = 5 * 60 * 1000;
/**
 * Accuracy radius of a cached position we still accept (meters), well below the 2 km radius.
 * With the approximate permission Android reports accuracies of kilometers, so such a cached
 * position never passes and we always take a fresh one (checked against the expo-location
 * source: `location.accuracy <= requiredAccuracy`). That is wanted: approximate is not
 * precise enough to serve from the cache, the UI warns about it separately.
 */
export const LAST_KNOWN_REQUIRED_ACCURACY_M = 500;
/**
 * Balanced only uses Wi-Fi and cell towers and found nothing on the emulator (it fakes GPS
 * only). High also uses GPS and falls back to the network, so it works indoors, too. A single
 * fix costs little battery.
 */
export const CURRENT_POSITION_ACCURACY = Accuracy.High;
/**
 * getCurrentPositionAsync has no timeout of its own: indoors it could wait forever. 30 s and
 * not shorter, because the timeout also runs while Google's "Location Accuracy" dialog is
 * open (shown when the device accuracy setting is off) and the user needs time to confirm it.
 */
export const CURRENT_POSITION_TIMEOUT_MS = 30 * 1000;

/** Asks for the permission if needed and returns where the device is. Never throws. */
export async function locateDevice(): Promise<LocationResult> {
  try {
    const response = await requestForegroundPermissionsAsync();
    const permission = {
      granted: response.granted,
      canAskAgain: response.canAskAgain,
      androidAccuracy: response.android?.accuracy,
    };
    return toLocationResult(permission, response.granted ? await findPosition() : null);
  } catch (error) {
    logDevError("permission request failed", error);
    return { kind: "permissionError" };
  }
}

/** Reads the permission without asking the user (for the settings). Throws if reading fails. */
export async function readLocationAccess(): Promise<LocationAccess> {
  const response = await getForegroundPermissionsAsync();
  return toLocationAccess({ state: response.status, androidAccuracy: response.android?.accuracy });
}

/** The cached position as fast path, otherwise a fresh one. Null if neither is available. */
async function findPosition() {
  return (await readLastKnown()) ?? (await readCurrent());
}

async function readLastKnown() {
  try {
    const lastKnown = await getLastKnownPositionAsync({
      maxAge: LAST_KNOWN_MAX_AGE_MS,
      requiredAccuracy: LAST_KNOWN_REQUIRED_ACCURACY_M,
    });
    return lastKnown?.coords ?? null;
  } catch (error) {
    logDevError("reading the cached position failed", error);
    return null; // not fatal: fall through to a fresh position
  }
}

async function readCurrent() {
  try {
    const current = await withTimeout(
      getCurrentPositionAsync({ accuracy: CURRENT_POSITION_ACCURACY }),
      CURRENT_POSITION_TIMEOUT_MS,
    );
    return current?.coords ?? null;
  } catch (error) {
    logDevError("reading the current position failed", error);
    return null; // services off, no provider or error: the caller reports "unavailable"
  }
}

function logDevError(what: string, error: unknown) {
  if (__DEV__) console.warn(`[location] ${what}`, error);
}
