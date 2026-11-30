// The only place that reads and writes the stored price list (ADR 0010, M15). localStorage is
// global once src/lib/supabase.ts has installed it. One key per user: another account on the
// device never sees these prices.
import { removeItemsWithPrefix } from "@/lib/localStorageKeys";

import { parsePriceCache, serializePriceCache, type StoredPrices } from "../logic/priceCache";

export const PRICE_CACHE_KEY_PREFIX = "price-cache:";

const keyFor = (userId: string) => `${PRICE_CACHE_KEY_PREFIX}${userId}`;

export function loadPriceCache(userId: string): StoredPrices | null {
  try {
    return parsePriceCache(localStorage.getItem(keyFor(userId)));
  } catch (error) {
    console.warn("Stored prices could not be loaded", error);
    return null;
  }
}

/** A failed write is only logged: the stored list is a convenience, never worth a crash. */
export function savePriceCache(userId: string, prices: StoredPrices): void {
  try {
    localStorage.setItem(keyFor(userId), serializePriceCache(prices));
  } catch (error) {
    console.warn("Prices could not be stored", error);
  }
}

/** Deletes the stored prices of all users on this device (used when signing out). */
export function clearAllPriceCaches(): void {
  try {
    removeItemsWithPrefix(PRICE_CACHE_KEY_PREFIX);
  } catch (error) {
    console.warn("Stored prices could not be cleared", error);
  }
}
