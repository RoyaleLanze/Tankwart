/** Longest side of an uploaded receipt photo in pixels (ADR 0019); keeps it far below 5 MiB. */
export const RECEIPT_MAX_SIDE_PX = 2048;

/** JPEG quality of the re-encoded photo (ADR 0019); 0.6 keeps printed text readable. */
export const RECEIPT_JPEG_QUALITY = 0.6;

/** One side to resize to; the other follows from the aspect ratio. */
export type ReceiptResize = { width: number } | { height: number };

/**
 * How to shrink a photo so its longest side is at most RECEIPT_MAX_SIDE_PX, or null if it is
 * small enough already (never enlarges). Only one side is given, so the aspect ratio stays.
 */
export function receiptResize(width: number, height: number): ReceiptResize | null {
  if (Math.max(width, height) <= RECEIPT_MAX_SIDE_PX) return null;
  return width >= height ? { width: RECEIPT_MAX_SIDE_PX } : { height: RECEIPT_MAX_SIDE_PX };
}
