import { useUserId } from "@/features/auth/hooks/sessionContext";

import { clearDraft } from "../api/draftStorage";

/** Returns a function that deletes the draft of one vehicle, e.g. when the vehicle is deleted. */
export function useClearDraft() {
  const userId = useUserId();
  return (vehicleId: string) => clearDraft(userId, vehicleId);
}
