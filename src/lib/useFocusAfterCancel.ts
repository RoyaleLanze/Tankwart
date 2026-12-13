import { useEffect, useRef, type ComponentRef, type RefObject } from "react";
import { AccessibilityInfo, findNodeHandle, type TextInput } from "react-native";

/**
 * Gives the screen reader focus back to `field` once a list was closed by cancelling (back key
 * or "Abbrechen"). The list is gone then and TalkBack's focus would be lost. Returns the
 * cancel wrapper: call it instead of `cancel`. Picking an entry does not use it.
 */
export function useFocusAfterCancel(
  isOpen: boolean,
  cancel: () => void,
  field: RefObject<ComponentRef<typeof TextInput> | null>,
) {
  const cancelled = useRef(false);
  useEffect(() => {
    if (isOpen || !cancelled.current) return;
    cancelled.current = false;
    const node = findNodeHandle(field.current);
    if (node) AccessibilityInfo.setAccessibilityFocus(node);
  }, [isOpen, field]);
  return () => {
    cancelled.current = true;
    cancel();
  };
}
