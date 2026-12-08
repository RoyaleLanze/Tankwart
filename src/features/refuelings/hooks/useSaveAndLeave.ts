import type { Href } from "expo-router";

import { useUserId } from "@/features/auth/hooks/sessionContext";

import type { SavedAs } from "../logic/saveOutcome";
import { postNotice } from "./noticeSlot";
import { useLeaveScreen } from "./useLeaveScreen";

/**
 * Saves with `submit` (see useRefuelingForm) and leaves the screen once it is saved: one step
 * back, or to `target` if given. The screen it lands on shows "saved" or, offline, "queued"
 * (ADR 0023), but only if this screen really closes. A save that leaves the form open (e.g. the photo upload failed) posts nothing:
 * the form says what went wrong. The notice is for the user this form was rendered for, read
 * before the save, not after it.
 */
export function useSaveAndLeave(
  submit: () => Promise<SavedAs | null>,
  isSubmitting: boolean,
  target?: Href,
) {
  const leave = useLeaveScreen(isSubmitting, target);
  const userId = useUserId();

  return async function saveAndLeave() {
    const savedAs = await submit();
    if (!savedAs) return;
    leave(() => postNotice(userId, savedAs));
  };
}
