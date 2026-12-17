import { FunctionsFetchError, FunctionsHttpError } from "@supabase/supabase-js";

import { supabase } from "@/lib/supabase";

import { deleteAccountErrorCode, type DeleteAccountErrorCode } from "../logic/deleteAccountErrors";

// Repository for the delete-account function (ADR 0025). It takes no body: the function reads the
// user from the token supabase-js sends along, so a user can only delete themselves.

/** A failed delete request with its code; messages.ts has the text for the user (ADR 0014). */
export class DeleteAccountError extends Error {
  constructor(
    readonly code: DeleteAccountErrorCode,
    options?: ErrorOptions,
  ) {
    super(`Account deletion failed: ${code}`, options);
    this.name = "DeleteAccountError";
  }
}

/** Deletes the signed-in account with all its data. Throws a DeleteAccountError. */
export async function deleteAccount(): Promise<void> {
  const { error } = await invoke();
  if (error) throw new DeleteAccountError(await errorCode(error), { cause: error });
}

async function invoke() {
  try {
    return await supabase.functions.invoke("delete-account");
  } catch (cause) {
    // invoke normally returns its errors; a thrown one (e.g. a TypeError) never reached the function.
    throw new DeleteAccountError("network", { cause });
  }
}

async function errorCode(error: unknown): Promise<DeleteAccountErrorCode> {
  if (error instanceof FunctionsFetchError) return "network";
  if (!(error instanceof FunctionsHttpError)) return "unknown";
  // For a non-2xx answer the context is the Response, whose body is { error: code }.
  const response: Response = error.context;
  const code = deleteAccountErrorCode(await response.json().catch(() => null));
  // A gateway can answer for the function (e.g. 401) without our body.
  return code === "unknown" && response.status === 401 ? "unauthorized" : code;
}
