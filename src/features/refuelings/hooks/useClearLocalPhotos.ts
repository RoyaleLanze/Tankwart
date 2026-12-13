import { clearPhotoCaches, clearUnsentPhotos } from "../api/localFiles";

/** Deletes leftover photo files, exports and the image cache of every user, e.g. when signing out. */
export const clearAllLocalPhotos = clearPhotoCaches;

/** Deletes the photos of unsent forms and old exports, at app start. */
export const clearUnsentLocalPhotos = clearUnsentPhotos;
