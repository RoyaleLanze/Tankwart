import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Linking } from "react-native";

import { translate } from "@/lib/i18n";

import { deleteLocalFile } from "../api/localFiles";
import {
  canUndoRemove,
  changeAfterRemove,
  hasPendingReceiptChange,
  KEEP_RECEIPT,
  receiptView,
  type PhotoSaveState,
  type UploadAttempt,
} from "../logic/receiptChange";
import type { ReceiptFieldModel } from "../types";
import { applyReceiptChange } from "./receiptSave";
import { useReceiptCapture } from "./useReceiptCapture";
import { useInvalidateRefuelings } from "./useRefuelings";
import { receiptUrlKey, useReceiptUrl } from "./useReceiptUrl";

/**
 * The receipt photo of the form (M3). Taking or removing only changes local state; `apply`
 * runs on save, after the refueling is stored, and uploads or deletes the photo. `field` is
 * what the photo field shows, `storedPath` the photo already stored (editing).
 */
export function useReceiptPhoto(vehicleId: string, refuelingId: string, storedPath: string | null) {
  // Set once an upload starts and never reset: the object may be in the bucket even if the
  // upload or the storing of the path failed, and "Entfernen" must then delete it on save.
  const uploadAttempt = useRef<UploadAttempt>("never");

  const [change, setChange] = useState(KEEP_RECEIPT);
  // State, not a ref: it decides whether "Rückgängig" is shown. Never reset, see canUndoRemove.
  const [saveState, setSaveState] = useState<PhotoSaveState>("untouched");
  // Counts the user's own changes (take, remove, undo) only: unlike `change` it stays put when a
  // save resets it, so the form can drop an outdated error without losing a fresh one.
  const [edits, setEdits] = useState(0);
  const { cameraProblem, take } = useReceiptCapture((uri) => {
    setChange({ kind: "replace", uri });
    setEdits((count) => count + 1);
  });
  const invalidateRefuelings = useInvalidateRefuelings(vehicleId);
  const queryClient = useQueryClient();
  const view = receiptView(change, storedPath);
  const url = useReceiptUrl(view.kind === "stored" ? view.path : null);

  // A photo that is replaced, removed or never saved (form closed) must not stay on the device.
  // Drafts do not store the photo (ADR 0010), so no stored draft needs the file.
  // Not while a save is running: leaving the form then must not take the file from the upload,
  // which deletes it itself once the photo is stored.
  const isApplying = useRef(false);
  const localUri = change.kind === "replace" ? change.uri : null;
  useEffect(() => {
    return () => {
      if (localUri && !isApplying.current) deleteLocalFile(localUri);
    };
  }, [localUri]);

  function remove() {
    setChange(changeAfterRemove(storedPath, uploadAttempt.current));
    setEdits((count) => count + 1);
  }

  function undoRemove() {
    setChange(KEEP_RECEIPT);
    setEdits((count) => count + 1);
    AccessibilityInfo.announceForAccessibility(translate("receipt.restored"));
  }

  /** Called once the refueling is saved. The list is loaded again, so it knows the new path. */
  async function apply() {
    isApplying.current = true;
    if (change.kind === "replace") uploadAttempt.current = "started";
    let outcome;
    try {
      outcome = await applyReceiptChange(refuelingId, change);
    } finally {
      isApplying.current = false;
    }
    if (outcome.status === "failed" && change.kind !== "keep") setSaveState("failed");
    // The upload deleted the local file; a second save of a form that stays open must not use it.
    if (outcome.status === "saved" && change.kind === "replace") {
      // Only if nothing changed meanwhile: a photo taken during the save must stay.
      setChange((current) => (current === change ? KEEP_RECEIPT : current));
    }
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
    hasPendingChange: hasPendingReceiptChange(change, storedPath),
    onTake: () => void take(),
    onRemove: remove,
    // Only a stored photo can come back: a removed local photo is already deleted from the device.
    onUndoRemove: canUndoRemove(change, storedPath, saveState) ? undoRemove : undefined,
    onOpenSettings: () => void Linking.openSettings(),
  };
  return { field, edits, applyPhoto: apply };
}
