import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { useUserId } from "@/features/auth/hooks/sessionContext";
import { translate, type TextKey } from "@/lib/i18n";

import { takeNotice, type RefuelingNotice } from "./noticeSlot";

const NOTICE_KEYS: Record<RefuelingNotice, TextKey> = {
  saved: "refuelings.savedNotice",
  queued: "refuelings.queuedNotice",
  deleted: "refuelings.deletedNotice",
  discarded: "refuelings.discardedNotice",
};

/**
 * For the screens a refueling flow ends on: whether to show the notice, its text and `dismiss`.
 * The slot is read when the screen gets the focus, so the screen the flow starts on never takes
 * its own notice. Leaving the screen hides the notice. The text stays after hiding, so the
 * snackbar does not fade out as an empty bar.
 */
export function useRefuelingNotice() {
  const userId = useUserId();
  const [notice, setNotice] = useState<RefuelingNotice | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useFocusEffect(
    useCallback(() => {
      const taken = takeNotice(userId);
      if (taken) {
        setNotice(taken);
        setIsVisible(true);
      }
      return () => setIsVisible(false);
    }, [userId]),
  );

  return {
    message: notice ? translate(NOTICE_KEYS[notice]) : "",
    isVisible,
    dismiss: () => setIsVisible(false),
  };
}
