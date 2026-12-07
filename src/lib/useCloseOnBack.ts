import { useEffect } from "react";
import { BackHandler } from "react-native";

/**
 * Makes the Android back key close an open menu and stop there. Paper's Menu listens to
 * `hardwareBackPress` too, but its handler returns nothing, so the press counts as unhandled and
 * also reaches Expo Router, which then leaves the tab. Returning `true` marks it as handled.
 */
export function useCloseOnBack(isOpen: boolean, close: () => void) {
  useEffect(() => {
    if (!isOpen) return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      close();
      return true;
    });
    return () => subscription.remove();
  }, [isOpen, close]);
}
