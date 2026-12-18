import type { Href } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { useUserId } from "@/features/auth/hooks/sessionContext";

import { type DeleteSubject, deleteRefuelingTitle } from "../messages";
import { postNotice } from "./noticeSlot";
import { useDeleteRefueling } from "./useDeleteRefueling";
import { useLeaveScreen } from "./useLeaveScreen";

/**
 * The delete flow of a refueling screen (edit and detail): confirmation dialog, request and
 * leaving afterwards. `dialogProps(id, subject)` fits ConfirmDeleteDialog as it is; `subject` puts
 * station and date into the question. The screen that owns
 * this hook stays mounted while the list drops the refueling, so the `onSuccess` of the request
 * still runs. `target` is where to go then (default: one step back); the screen it lands on shows
 * "deleted", if this screen really closes. The user id is read at render, not after the request.
 */
export function useRefuelingDeletion(vehicleId: string, target?: Href) {
  const { t } = useTranslation();
  const deletion = useDeleteRefueling(vehicleId);
  const leave = useLeaveScreen(deletion.isDeleting, target);
  const userId = useUserId();
  const [isConfirming, setIsConfirming] = useState(false);

  function close() {
    setIsConfirming(false);
    deletion.reset(); // An old error must not show up in the next dialog.
  }

  return {
    isDeleting: deletion.isDeleting,
    isDeleted: deletion.isDeleted,
    isConfirming,
    // A wrapper: the app bar passes its press event, which must not become `beforeLeaving`.
    leave: () => leave(),
    open: () => setIsConfirming(true),
    dialogProps: (id: string, subject?: DeleteSubject) => ({
      visible: isConfirming,
      title: deleteRefuelingTitle(subject),
      message: t("refuelingForm.deleteMessage"),
      error: deletion.errorText ?? undefined,
      isDeleting: deletion.isDeleting,
      onConfirm: () =>
        deletion.remove(id, {
          onSuccess: () => {
            leave(() => postNotice(userId, "deleted"));
          },
        }),
      onDismiss: close,
    }),
  };
}
