import { File, Paths } from "expo-file-system";
import { isAvailableAsync, shareAsync } from "expo-sharing";

const CSV_MIME_TYPE = "text/csv";

/** The device has no share dialog (ADR 0024); the hook shows its own text for it. */
export class SharingUnavailableError extends Error {
  constructor() {
    super("Sharing is not available on this device");
  }
}

/**
 * Writes the text into the app's cache and opens the system share dialog for it. The file is
 * overwritten by the next export of the same name, so no old copies pile up. Resolves when the
 * dialog is open, not when the user picked a target (Android reports no result).
 */
export async function shareCsvFile(fileName: string, content: string, dialogTitle: string) {
  if (!(await isAvailableAsync())) throw new SharingUnavailableError();
  const file = new File(Paths.cache, fileName);
  file.create({ overwrite: true });
  await file.write(content);
  await shareAsync(file.uri, { mimeType: CSV_MIME_TYPE, dialogTitle });
}
