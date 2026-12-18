import { useUserId } from "@/features/auth/hooks/sessionContext";

import { postNotice } from "./noticeSlot";
import { useLeaveScreen } from "./useLeaveScreen";

/**
 * Discards a failed refueling with `discard` (useFailedRefuelingActions) and closes its detail
 * screen; the screen below says "discarded", like after deleting. Discarding is local and
 * instant, so the screen is never busy.
 */
export function useDiscardAndLeave(discard: (id: string) => void) {
  const leave = useLeaveScreen(false);
  const userId = useUserId();

  return function discardAndLeave(id: string) {
    leave(() => postNotice(userId, "discarded"));
    discard(id);
  };
}
