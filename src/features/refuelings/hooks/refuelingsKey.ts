/**
 * Cache key of one vehicle's refuelings (ADR 0008). Home, history and statistics all derive
 * from this one entry, so a change only has to update it. In its own file, so the mutations can
 * use it without importing useRefuelings, which reads the queue (no import cycle).
 */
export function refuelingsKey(vehicleId: string | undefined) {
  return ["refuelings", vehicleId] as const;
}
