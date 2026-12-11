import { useState } from "react";
import type { LayoutChangeEvent } from "react-native";

import type { ReceiptFieldModel } from "@/features/refuelings/types";

type TargetLayoutHandler = (id: string, active: boolean, event: LayoutChangeEvent) => boolean;

/**
 * Scrolls the receipt block into view once, after the user's own receipt action: the camera hint,
 * the settings button and the new photo then appear without scrolling. Tapping "take" arms it, the
 * first growth of the block consumes it, so a later preview load or edits elsewhere never move the
 * form. It is off while offline, because the offline hint is not a result of the user's action.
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
    onLayout: (event: LayoutChangeEvent) => {
      if (onTargetLayoutFor("receipt", active, event)) setArmed(false);
    },
  };
}
