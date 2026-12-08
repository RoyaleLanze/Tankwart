import { onlineManager } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";

const subscribe = (onChange: () => void) => onlineManager.subscribe(onChange);
const isOnline = () => onlineManager.isOnline();

/**
 * Whether the device is online, as TanStack Query knows it (connectOnlineManager, ADR 0023). The
 * UI reads it here instead of from expo-network, so screens and the queue agree.
 */
export function useIsOnline(): boolean {
  return useSyncExternalStore(subscribe, isOnline);
}
