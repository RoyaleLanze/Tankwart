import { clearAllPriceCaches } from "../api/priceCacheStorage";

/** Deletes the stored prices of every user on the device, e.g. when signing out. */
export const clearAllStoredPrices = clearAllPriceCaches;
