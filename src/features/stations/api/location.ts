import {
  Accuracy,
  getCurrentPositionAsync,
  getLastKnownPositionAsync,
  requestForegroundPermissionsAsync,
} from "expo-location";

import { toLocationResult, type LocationResult } from "../logic/locationResult";

// Device location (ADR 0002): the only place that talks to expo-location. Foreground only; the
// permission is asked when the user starts a search, never on mount.

/** A cached position up to this old is good enough: the smallest search radius is 2 km. */
const LAST_KNOWN_MAX_AGE_MS = 5 * 60 * 1000;
/** Accuracy radius of a cached position we still accept (meters), well below the 2 km radius. */
const LAST_KNOWN_REQUIRED_ACCURACY_M = 500;
/**
 * Balanced only uses Wi-Fi and cell towers and found nothing on the emulator (it fakes GPS
 * only). High also uses GPS and falls back to the network, so it works indoors, too. A single
 * fix costs little battery.
 */
const CURRENT_POSITION_ACCURACY = Accuracy.High;
/** getCurrentPositionAsync has no timeout of its own: indoors it could wait forever. */
const CURRENT_POSITION_TIMEOUT_MS = 15 * 1000;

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
  } catch {
    return { kind: "unavailable" };
  }
}

/** The cached position as fast path, otherwise a fresh one. Null if neither is available. */
async function findPosition() {
  const lastKnown = await getLastKnownPositionAsync({
    maxAge: LAST_KNOWN_MAX_AGE_MS,
    requiredAccuracy: LAST_KNOWN_REQUIRED_ACCURACY_M,
  });
  if (lastKnown) return lastKnown.coords;
  try {
    const current = await withTimeout(
      getCurrentPositionAsync({ accuracy: CURRENT_POSITION_ACCURACY }),
      CURRENT_POSITION_TIMEOUT_MS,
    );
    return current?.coords ?? null;
  } catch {
    return null; // services off, no provider or error: the caller reports "unavailable"
  }
}

/** Resolves with null after `ms`; the abandoned request is harmless. */
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
