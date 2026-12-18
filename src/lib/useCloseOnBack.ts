import { useEffect } from "react";
import { BackHandler } from "react-native";

/**
 * Makes the Android back key close an open menu or list and stop there. Paper's Menu listens to
 * `hardwareBackPress` too, but its handler returns nothing, so the press counts as unhandled and
 * also reaches Expo Router, which then leaves the tab. Returning `true` marks it as handled.
 *
 * Does not depend on the order in which Paper's listener and this one were registered: whichever
 * runs first closes the menu, and `true` stops the chain. `close` may therefore be called twice
 * and must be idempotent (all call sites only reset state, e.g. `setState(false)`).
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
