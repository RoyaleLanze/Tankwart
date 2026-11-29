import { useUserId } from "@/features/auth/hooks/sessionContext";

import { clearAllDrafts, clearDraft } from "../api/draftStorage";

/** Deletes the drafts of every user on the device, e.g. when signing out. */
export const clearAllRefuelingDrafts = clearAllDrafts;

/** Returns a function that deletes the draft of one vehicle, e.g. when the vehicle is deleted. */
export function useClearDraft() {
  const userId = useUserId();
  return (vehicleId: string) => clearDraft(userId, vehicleId);
}
