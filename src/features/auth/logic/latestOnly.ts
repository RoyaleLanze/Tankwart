/**
 * Lets only the most recent of several overlapping async reads apply its result. Call `start()`
 * when a read begins and check `isLatest(ticket)` before using its result. Any later `start()`,
 * also for a pushed event, makes older tickets stale. `cancel()` makes all of them stale.
 */
export function createLatestOnly() {
  let current = 0;
  return {
    start: () => ++current,
    isLatest: (ticket: number) => ticket === current,
    cancel: () => {
      current += 1;
    },
  };
}
