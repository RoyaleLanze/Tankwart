import { Directory, File, Paths } from "expo-file-system";
import { isAvailableAsync, shareAsync } from "expo-sharing";

import { EXPORT_FOLDER } from "./localFiles";

const CSV_MIME_TYPE = "text/csv";

/** The device has no share dialog (ADR 0024); the hook shows its own text for it. */
export class SharingUnavailableError extends Error {
  constructor() {
    super("Sharing is not available on this device");
  }
}

/**
 * Writes the text into the exports folder of the app's cache and opens the system share dialog
 * for it. The file is not deleted right away, the receiving app may still read it. It is
 * overwritten by the next export of the same name and the folder is emptied at app start and on
 * sign-out (localFiles.ts). Resolves when the dialog is open, not when the user picked a target
 * (Android reports no result).
 */
export async function shareCsvFile(fileName: string, content: string, dialogTitle: string) {
  if (!(await isAvailableAsync())) throw new SharingUnavailableError();
  const folder = new Directory(Paths.cache, EXPORT_FOLDER);
  folder.create({ idempotent: true, intermediates: true });
  const file = new File(folder, fileName);
  file.create({ overwrite: true });
  await file.write(content);
  await shareAsync(file.uri, { mimeType: CSV_MIME_TYPE, dialogTitle });
}
