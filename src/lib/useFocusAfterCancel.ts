import { useEffect, useRef, type ComponentRef, type RefObject } from "react";
import { AccessibilityInfo, type View } from "react-native";

/** Handle of a native view, see `useFocusAfterCancel`. */
export type ViewRef = RefObject<ComponentRef<typeof View> | null>;

/**
 * Gives the screen reader focus to `target` once a list was closed by cancelling (back key or
 * "Abbrechen"). The list is gone then and TalkBack's focus would be lost. `target` is a native
 * view (a host ref: Paper's TextInput ref is no host instance, so the field is wrapped in a View).
 * Returns the cancel wrapper to call instead of `cancel`; picking an entry does not use it.
 */
export function useFocusAfterCancel(isOpen: boolean, cancel: () => void, target: ViewRef) {
  const cancelled = useRef(false);
  useEffect(() => {
    if (isOpen || !cancelled.current) return;
    cancelled.current = false;
    if (target.current) AccessibilityInfo.sendAccessibilityEvent(target.current, "focus");
  }, [isOpen, target]);
  return () => {
    // Only a cancel of an open list counts; a late cancel must not focus after a later pick.
    if (isOpen) cancelled.current = true;
    cancel();
  };
}
