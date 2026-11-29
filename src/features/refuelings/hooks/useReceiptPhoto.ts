import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Linking } from "react-native";

import { captureReceiptPhoto } from "../api/receiptCamera";
import { changeAfterRemove, KEEP_RECEIPT, receiptView } from "../logic/receiptChange";
import type { CameraProblem, ReceiptFieldModel } from "../types";
import { applyReceiptChange } from "./receiptSave";
import { useInvalidateRefuelings } from "./useRefuelings";
import { receiptUrlKey, useReceiptUrl } from "./useReceiptUrl";

/**
 * The receipt photo of the form (M3). Taking or removing only changes local state; `apply`
 * runs on save, after the refueling is stored, and uploads or deletes the photo. `field` is
 * what the photo field shows, `storedPath` the photo already stored (editing).
 */
export function useReceiptPhoto(vehicleId: string, refuelingId: string, storedPath: string | null) {
  const [change, setChange] = useState(KEEP_RECEIPT);
  const [cameraProblem, setCameraProblem] = useState<CameraProblem | null>(null);
  const [changeFailed, setChangeFailed] = useState(false);
  const invalidateRefuelings = useInvalidateRefuelings(vehicleId);
  const queryClient = useQueryClient();
  const view = receiptView(change, storedPath);
  const url = useReceiptUrl(view.kind === "stored" ? view.path : null);

  async function take() {
    const result = await captureReceiptPhoto();
    setCameraProblem(result.kind === "problem" ? result.problem : null);
    if (result.kind !== "photo") return;
    setChange({ kind: "replace", uri: result.uri });
    setChangeFailed(false);
  }

  function remove() {
    setChange(changeAfterRemove(storedPath));
    setChangeFailed(false);
  }

  /** Called once the refueling is saved. The list is loaded again, so it knows the new path. */
  async function apply() {
    const outcome = await applyReceiptChange(refuelingId, change);
    setChangeFailed(outcome.status !== "saved");
    if (outcome.status === "saved" && change.kind !== "keep") {
      // The name stays the same when the photo is replaced, so the cached link shows the old one.
      if (storedPath) queryClient.removeQueries({ queryKey: receiptUrlKey(storedPath) });
      await invalidateRefuelings();
    }
    return outcome;
  }

  const field: ReceiptFieldModel = {
    hasPhoto: view.kind !== "none",
    uri: view.kind === "local" ? view.uri : (url.data ?? null),
    isLoading: view.kind === "stored" && url.isPending,
    loadFailed: view.kind === "stored" && url.isError,
    cameraProblem,
    changeFailed,
    onTake: () => void take(),
    onRemove: remove,
    onOpenSettings: () => void Linking.openSettings(),
  };
  return { field, applyPhoto: apply, resetFailure: () => setChangeFailed(false) };
}
