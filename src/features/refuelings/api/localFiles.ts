import { Directory, File, Paths } from "expo-file-system";

// Receipt photos only live in the app's cache until they are uploaded (ADR 0020), CSV exports
// until the app is closed or the user signs out (ADR 0024). Deleting is best-effort: a failure is
// logged, but never breaks saving or signing out.

// Where the libraries put their output (expo-image-picker: camera original, expo-image-manipulator:
// re-encoded copy). Both names are fixed in the native code of the libraries.
const UNSENT_PHOTO_FOLDERS = ["ImagePicker", "ImageManipulator"];
/** Where CSV exports are written (they hold the user's data); cleared with the photos. */
export const EXPORT_FOLDER = "exports";
// Fresco's disk cache of the React Native Image (viewed receipts via signed URL). The name is
// Fresco-internal; a missing folder is just a cache miss. Only cleared on sign-out.
const IMAGE_CACHE_FOLDER = "image_cache";

/** Deletes one local file; a file that is already gone is fine. */
export function deleteLocalFile(uri: string): void {
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch (error) {
    console.warn("Local photo could not be deleted", error);
  }
}

function deleteCacheFolders(names: string[]): void {
  for (const name of names) {
    try {
      const folder = new Directory(Paths.cache, name);
      if (folder.exists) folder.delete();
    } catch (error) {
      console.warn("Photo cache could not be cleared", error);
    }
  }
}

/**
 * Empties the folders of unsent photos and old exports at app start: no form holds a photo then
 * and drafts store none (ADR 0010), so what is left is the photo of a killed app (may carry GPS
 * data). An export has long been shared by then.
 */
export function clearUnsentPhotos(): void {
  deleteCacheFolders([...UNSENT_PHOTO_FOLDERS, EXPORT_FOLDER]);
}

/**
 * Empties the photo folders, the exports and the image cache when signing out. An upload that is still
 * running then fails; accepted, the user is signing out anyway.
 */
export function clearPhotoCaches(): void {
  deleteCacheFolders([...UNSENT_PHOTO_FOLDERS, EXPORT_FOLDER, IMAGE_CACHE_FOLDER]);
}
