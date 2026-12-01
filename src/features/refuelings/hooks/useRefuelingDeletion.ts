import type { Href } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { usePostRefuelingNotice } from "./refuelingNotice";
import { useDeleteRefueling } from "./useDeleteRefueling";
import { useLeaveScreen } from "./useLeaveScreen";

/**
 * The delete flow of a refueling screen (edit and detail): confirmation dialog, request and
 * leaving afterwards. `dialogProps(id)` fits ConfirmDeleteDialog as it is. The screen that owns
 * this hook stays mounted while the list drops the refueling, so the `onSuccess` of the request
 * still runs. `target` is where to go then (default: one step back); the screen it lands on shows
 * "deleted".
 */
export function useRefuelingDeletion(vehicleId: string, target?: Href) {
  const { t } = useTranslation();
  const deletion = useDeleteRefueling(vehicleId);
  const leave = useLeaveScreen(deletion.isDeleting, target);
  const postNotice = usePostRefuelingNotice();
  const [isConfirming, setIsConfirming] = useState(false);

  function close() {
    setIsConfirming(false);
    deletion.reset(); // An old error must not show up in the next dialog.
  }

  return {
    isDeleting: deletion.isDeleting,
    isDeleted: deletion.isDeleted,
    isConfirming,
    leave,
    open: () => setIsConfirming(true),
    dialogProps: (id: string) => ({
      visible: isConfirming,
      title: t("refuelingForm.deleteTitle"),
      message: t("refuelingForm.deleteMessage"),
      error: deletion.errorText ?? undefined,
      isDeleting: deletion.isDeleting,
      onConfirm: () =>
        deletion.remove(id, {
          onSuccess: () => {
            postNotice("deleted");
            leave();
          },
        }),
      onDismiss: close,
    }),
  };
}
