import { clearPhotoCaches, clearUnsentPhotos } from "../api/localFiles";

/** Deletes the leftover photo files and the image cache of every user, e.g. when signing out. */
export const clearAllLocalPhotos = clearPhotoCaches;

/** Deletes the photos of unsent forms, at app start. */
export const clearUnsentLocalPhotos = clearUnsentPhotos;
