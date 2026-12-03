import { Directory, File, Paths } from "expo-file-system";

// Receipt photos only live in the app's cache until they are uploaded (ADR 0020). Deleting is
// best-effort: a failure is logged, but never breaks saving or signing out.

// Where the libraries put their output (expo-image-picker: camera original, expo-image-manipulator:
// re-encoded copy). Both names are fixed in the native code of the libraries.
const PHOTO_CACHE_FOLDERS = ["ImagePicker", "ImageManipulator"];

/** Deletes one local file; a file that is already gone is fine. */
export function deleteLocalFile(uri: string): void {
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch (error) {
    console.warn("Local photo could not be deleted", error);
  }
}

/** Empties the photo cache folders, e.g. when signing out. */
export function clearPhotoCaches(): void {
  for (const name of PHOTO_CACHE_FOLDERS) {
    try {
      const folder = new Directory(Paths.cache, name);
      if (folder.exists) folder.delete();
    } catch (error) {
      console.warn("Photo cache could not be cleared", error);
    }
  }
}
