import { useState } from "react";
import type { LayoutChangeEvent } from "react-native";

import type { ReceiptFieldModel } from "@/features/refuelings/types";

type TargetLayoutHandler = (id: string, active: boolean, event: LayoutChangeEvent) => boolean;

/**
 * Scrolls the receipt block into view once, after the user's own receipt action: the camera hint,
 * the settings button, the new photo and the restored preview then appear without scrolling.
 * Tapping "take" or "undo remove" arms it, the first growth of the block consumes it, so a later
 * preview load or edits elsewhere never move the form. It is off while offline, because the offline
 * hint is not a result of the user's action (only the new-refueling form sets it).
 */
export function useReceiptReveal(
  receipt: ReceiptFieldModel,
  onTargetLayoutFor: TargetLayoutHandler,
) {
  const [armed, setArmed] = useState(false);
  const active = armed && !receipt.isOffline;

  return {
    onTake: () => {
      setArmed(true);
      receipt.onTake();
    },
    onUndoRemove: receipt.onUndoRemove
      ? () => {
          setArmed(true);
          receipt.onUndoRemove?.();
        }
      : undefined,
    onLayout: (event: LayoutChangeEvent) => {
      if (onTargetLayoutFor("receipt", active, event)) setArmed(false);
    },
  };
}
