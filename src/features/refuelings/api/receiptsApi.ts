import { supabase } from "@/lib/supabase";

import { ReceiptError, receiptErrorCode } from "../logic/receiptError";
import {
  RECEIPT_CONTENT_TYPE,
  RECEIPT_URL_TTL_SECONDS,
  RECEIPTS_BUCKET,
  receiptPath,
} from "../logic/receiptPath";

// Repository for receipt photos (M3, ADR 0012): the private bucket 'receipts' and the column
// refuelings.receipt_path. uploadReceipt, removeReceipt and getReceiptUrl throw a ReceiptError
// with a code (ADR 0014). The three helpers at the end throw the raw Supabase
// error, because deleteRefueling and deleteVehicle already classify those.

/** The signed-in user's id from the stored session (no request); the path starts with it. */
async function currentUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw new ReceiptError(receiptErrorCode(error), error);
  if (!data.session) throw new ReceiptError("rejected", new Error("Not signed in"));
  return data.session.user.id;
}

/** The bytes of the photo the camera left on the device. */
async function readLocalFile(localUri: string): Promise<ArrayBuffer> {
  try {
    const response = await fetch(localUri);
    return await response.arrayBuffer();
  } catch (error) {
    // The file is on the device, so a retry cannot help: not a network error.
    throw new ReceiptError("rejected", error);
  }
}

/**
 * Uploads the photo of a refueling and stores its path on the row. `upsert` makes the upload
 * repeatable: after a timeout the server may have stored the file anyway, and the retry then
 * overwrites it instead of failing with 409. It is also how a photo is replaced.
 */
export async function uploadReceipt(refuelingId: string, localUri: string): Promise<string> {
  const path = receiptPath(await currentUserId(), refuelingId);
  const body = await readLocalFile(localUri);
  const { error } = await supabase.storage
    .from(RECEIPTS_BUCKET)
    .upload(path, body, { contentType: RECEIPT_CONTENT_TYPE, upsert: true });
  if (error) throw new ReceiptError(receiptErrorCode(error), error);
  await setReceiptPath(refuelingId, path);
  return path;
}

/**
 * Deletes the photo and clears the path. The object goes first: if clearing the path fails
 * afterwards, the row points to a missing object (shown as "not found") and the user can try
 * again. The other way round would leave a photo nobody can reach.
 */
export async function removeReceipt(refuelingId: string): Promise<void> {
  const path = receiptPath(await currentUserId(), refuelingId);
  try {
    await removeReceiptObjects([path]);
    await setReceiptPath(refuelingId, null);
  } catch (error) {
    throw error instanceof ReceiptError ? error : new ReceiptError(receiptErrorCode(error), error);
  }
}

/** A short-lived link to show the photo. A missing object ends in `receiptNotFound`. */
export async function getReceiptUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from(RECEIPTS_BUCKET)
    .createSignedUrl(path, RECEIPT_URL_TTL_SECONDS);
  if (error) throw new ReceiptError(receiptErrorCode(error), error);
  return data.signedUrl;
}

/** Sets or clears the path; `single()` fails if the refueling is gone, so it is no silent no-op. */
async function setReceiptPath(refuelingId: string, path: string | null): Promise<void> {
  const { error } = await supabase
    .from("refuelings")
    .update({ receipt_path: path })
    .eq("id", refuelingId)
    .select("id")
    .single();
  if (error) throw new ReceiptError(receiptErrorCode(error), error);
}

/**
 * Deletes photo objects in one call. Names that do not exist are no error, so a repeated
 * delete after a failed one is fine. Used before the row or vehicle is deleted, because the
 * database cascade does not touch Storage.
 */
export async function removeReceiptObjects(paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  const { error } = await supabase.storage.from(RECEIPTS_BUCKET).remove(paths);
  if (error) throw error;
}

/**
 * The photo paths of all refuelings of a vehicle. Like listRefuelings it has no `.range()`:
 * PostgREST caps the list at 1000, far above realistic use.
 */
export async function listReceiptPaths(vehicleId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from("refuelings")
    .select("receipt_path")
    .eq("vehicle_id", vehicleId)
    .not("receipt_path", "is", null);
  if (error) throw error;
  return data.flatMap((row) => (row.receipt_path === null ? [] : [row.receipt_path]));
}

/** The photo path of one refueling, or null: no photo, or the row is gone. */
export async function getReceiptPath(refuelingId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from("refuelings")
    .select("receipt_path")
    .eq("id", refuelingId)
    .maybeSingle();
  if (error) throw error;
  return data?.receipt_path ?? null;
}
