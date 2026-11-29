/** Private Storage bucket for receipt photos (migration 20261129120000, ADR 0012). */
export const RECEIPTS_BUCKET = "receipts";

/** A signed link is only needed to show the photo once, so it expires quickly. */
export const RECEIPT_URL_TTL_SECONDS = 60;

/** The photo is saved as JPEG before the upload; the bucket also checks the MIME type. */
export const RECEIPT_CONTENT_TYPE = "image/jpeg";

/**
 * Object name in the bucket: `<userId>/<refuelingId>.jpg`. The database CHECK and the Storage
 * policies accept exactly this shape, and the account deletion removes everything under
 * `<userId>/`. One refueling has one photo, so replacing it means overwriting this name.
 */
export function receiptPath(userId: string, refuelingId: string): string {
  return `${userId}/${refuelingId}.jpg`;
}
