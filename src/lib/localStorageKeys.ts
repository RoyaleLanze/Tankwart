/**
 * Removes every localStorage item whose key starts with `prefix`. The keys are collected
 * first, because removing an item shifts the index of the following ones. Throws if the
 * storage is broken; the caller decides how to report it.
 */
export function removeItemsWithPrefix(prefix: string): void {
  const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i));
  for (const key of keys) {
    if (key?.startsWith(prefix)) localStorage.removeItem(key);
  }
}
