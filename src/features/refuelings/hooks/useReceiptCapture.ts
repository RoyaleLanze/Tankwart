import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, AppState } from "react-native";

import { translate } from "@/lib/i18n";

import { captureReceiptPhoto, isCameraPermissionGranted } from "../api/receiptCamera";
import type { CameraProblem } from "../types";

/**
 * Takes the receipt photo with the system camera and keeps the camera hint. After the settings
 * the permission may be granted: it is read again (without asking) when the app returns to the
 * foreground while the hint stands. The return from the camera app lands there, too; the
 * `cancelled` flag drops an answer that arrives after the hint changed.
 */
export function useReceiptCapture(onPhoto: (uri: string) => void) {
  const [cameraProblem, setCameraProblem] = useState<CameraProblem | null>(null);
  const isDenied = cameraProblem === "denied";
  // Also read by the listener below. A ref: two taps before the next render must not both open the camera (state would be false).
  const isTaking = useRef(false);

  useEffect(() => {
    if (!isDenied) return;
    let cancelled = false;
    const subscription = AppState.addEventListener("change", (state) => {
      // The permission dialog of take() lets the app return, too: take() sets the hint itself.
      if (state !== "active" || isTaking.current) return;
      void isCameraPermissionGranted().then((granted) => {
        if (cancelled || !granted || isTaking.current) return;
        setCameraProblem((problem) => (problem === "denied" ? null : problem));
        // The hint with the focused "Einstellungen öffnen" button disappears: say why.
        AccessibilityInfo.announceForAccessibility(translate("receipt.cameraGranted"));
      });
    });
    return () => {
      cancelled = true;
      subscription.remove();
    };
  }, [isDenied]);

  async function take() {
    if (isTaking.current) return;
    isTaking.current = true;
    try {
      const result = await captureReceiptPhoto();
      setCameraProblem(result.kind === "problem" ? result.problem : null);
      if (result.kind === "photo") onPhoto(result.uri);
    } finally {
      isTaking.current = false;
    }
  }

  return { cameraProblem, take };
}
