import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { AppState, Linking } from "react-native";

import { deleteLocalFile } from "../api/localFiles";
import { captureReceiptPhoto, isCameraPermissionGranted } from "../api/receiptCamera";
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

  // After the settings the permission may be granted: read it again (without asking) when the
  // app returns to the foreground and the hint stands. The return from the camera app also
  // lands here; a granted permission then only clears the hint, which take() sets anew anyway.
  const isDenied = cameraProblem === "denied";
  useEffect(() => {
    if (!isDenied) return;
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") return;
      void isCameraPermissionGranted().then((granted) => {
        if (granted) setCameraProblem(null);
      });
    });
    return () => subscription.remove();
  }, [isDenied]);

  // A ref: two taps before the next render must not both open the camera (state would be false).
  const isTaking = useRef(false);
  async function take() {
    if (isTaking.current) return;
    isTaking.current = true;
    try {
      const result = await captureReceiptPhoto();
      setCameraProblem(result.kind === "problem" ? result.problem : null);
      if (result.kind !== "photo") return;
      setChange({ kind: "replace", uri: result.uri });
    } finally {
      isTaking.current = false;
    }
  }

  function remove() {
    setChange(changeAfterRemove(storedPath));
  }

  /** Called once the refueling is saved. The list is loaded again, so it knows the new path. */
  async function apply() {
    isApplying.current = true;
    let outcome;
    try {
      outcome = await applyReceiptChange(refuelingId, change);
    } finally {
      isApplying.current = false;
    }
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
    hasPendingChange: storedPath !== null && change.kind !== "keep",
    onTake: () => void take(),
    onRemove: remove,
    onOpenSettings: () => void Linking.openSettings(),
  };
  return { field, applyPhoto: apply };
}
