import { onlineManager } from "@tanstack/react-query";
import { addNetworkStateListener, getNetworkStateAsync, type NetworkState } from "expo-network";

/**
 * Online means connected, and Android did not report the network as without internet (ADR 0023).
 * `isInternetReachable` is false on a network Android could not validate, e.g. a hotspot that
 * waits for a sign-in page. Undefined (not known yet) does not count as offline.
 */
export function isOnline(state: NetworkState): boolean {
  return state.isConnected === true && state.isInternetReachable !== false;
}

/**
 * Tells TanStack Query whether the device is online. React Native has no browser events for it,
 * so without this the app always counts as online. Called once at start, before the QueryClient
 * mounts. The listener only reports changes, so the current state is read once as well; an event
 * that arrives first wins, because it is newer.
 */
export function connectOnlineManager(): void {
  onlineManager.setEventListener((setOnline) => {
    let hasEvent = false;
    const subscription = addNetworkStateListener((state) => {
      hasEvent = true;
      setOnline(isOnline(state));
    });
    getNetworkStateAsync().then(
      (state) => {
        if (!hasEvent) setOnline(isOnline(state));
      },
      // The app then stays "online" (TanStack's default) until the first event, as before.
      (error: unknown) => console.warn("Network state could not be read", error),
    );
    return () => subscription.remove();
  });
}
