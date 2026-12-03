import { supabase } from "@/lib/supabase";

import { ReceiptError, receiptErrorCode } from "../logic/receiptError";
import {
  RECEIPT_CONTENT_TYPE,
  RECEIPT_URL_TTL_SECONDS,
  RECEIPTS_BUCKET,
  receiptPath,
} from "../logic/receiptPath";
import { deleteLocalFile } from "./localFiles";
import { reencodeReceiptImage } from "./receiptImage";

// Repository for receipt photos (M3, ADR 0012): the private bucket 'receipts' and the column
// refuelings.receipt_path. uploadReceipt, removeReceipt and getReceiptUrl throw a ReceiptError
// with a code (ADR 0014). removeReceiptObjects at the end throws the raw Storage error, because
// deleteRefueling and deleteVehicle already classify those (only a missing session is a ReceiptError).

const LOCAL_FILE_SCHEME = "file://";

/** The signed-in user's id from the stored session (no request); the path starts with it. */
async function currentUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw new ReceiptError(receiptErrorCode(error), error);
  if (!data.session) throw new ReceiptError("rejected", new Error("Not signed in"));
  return data.session.user.id;
}

/**
 * The bytes of the photo the camera left on the device, re-encoded first (ADR 0019: no EXIF,
 * no GPS, limited size). Only `file://` is read, so a bad URI can never make the app request a
 * web address. Everything here is a problem of the file, not of the network, so a retry cannot
 * help: `rejected`. `response.ok` is not checked, its value for `file://` depends on the
 * platform; an empty file is caught by its size instead.
 */
async function readLocalFile(localUri: string): Promise<ArrayBuffer> {
  if (!localUri.startsWith(LOCAL_FILE_SCHEME)) {
    throw new ReceiptError("rejected", new Error("Receipt photo must be a local file"));
  }
  let reencodedUri: string | undefined;
  try {
    reencodedUri = await reencodeReceiptImage(localUri);
    const response = await fetch(reencodedUri);
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength === 0) throw new Error("Receipt photo file is empty");
    return bytes;
  } catch (error) {
    throw new ReceiptError("rejected", error);
  } finally {
    // The bytes are in memory now; every upload attempt re-encodes the original anyway.
    if (reencodedUri) deleteLocalFile(reencodedUri);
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
  // Stored on the server: the camera original (may carry GPS data) is no longer needed.
  deleteLocalFile(localUri);
  return path;
}

/**
 * Deletes the photo and clears the path. The object goes first: if clearing the path fails
 * afterwards, the row points to a missing object (shown as "not found") and the user can try
 * again. The other way round would leave a photo nobody can reach.
 */
export async function removeReceipt(refuelingId: string): Promise<void> {
  try {
    await removeReceiptObjects([refuelingId]);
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
 * Deletes the photo objects of these refuelings in one call. The name is `<uid>/<id>.jpg`, so
 * the ids are enough, no lookup of `receipt_path`: that also removes a photo whose upload
 * worked but whose path could not be stored. Names that do not exist are no error, so a
 * repeat after a failed delete is fine. Used before the row or vehicle is deleted, because the
 * database cascade does not touch Storage.
 */
export async function removeReceiptObjects(refuelingIds: string[]): Promise<void> {
  if (refuelingIds.length === 0) return;
  const userId = await currentUserId();
  const paths = refuelingIds.map((id) => receiptPath(userId, id));
  const { error } = await supabase.storage.from(RECEIPTS_BUCKET).remove(paths);
  if (error) throw error;
}
