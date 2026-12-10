import * as ImagePicker from "expo-image-picker";

import type { CameraProblem } from "../types";

// The system camera (ADR 0002, no own camera UI). The picker returns the original (quality 1,
// no second compression); resizing and compressing happen once before the upload (ADR 0019).
const CAMERA_QUALITY = 1;

/** How taking a photo ended; a refused permission or a missing camera app is a result. */
export type CaptureResult =
  | { kind: "photo"; uri: string }
  | { kind: "cancelled" }
  | { kind: "problem"; problem: CameraProblem };

/** Asks for the camera permission if needed, then opens the camera app once. */
export async function captureReceiptPhoto(): Promise<CaptureResult> {
  try {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return { kind: "problem", problem: "denied" };
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      quality: CAMERA_QUALITY,
    });
    const asset = result.assets?.[0];
    return result.canceled || !asset ? { kind: "cancelled" } : { kind: "photo", uri: asset.uri };
  } catch {
    // E.g. no camera app installed; the details would not help the user.
    return { kind: "problem", problem: "unavailable" };
  }
}

/** Whether the camera permission is granted now, read without asking (e.g. after the settings). */
export async function isCameraPermissionGranted(): Promise<boolean> {
  try {
    return (await ImagePicker.getCameraPermissionsAsync()).granted;
  } catch {
    return false;
  }
}
