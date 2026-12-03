import { clearPhotoCaches } from "../api/localFiles";

/** Deletes the leftover photo files in the cache of every user, e.g. when signing out. */
export const clearAllLocalPhotos = clearPhotoCaches;
