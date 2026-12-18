// Supabase adapters for the handler, all with the service-role client. Kept out of index.ts so the
// integration test can run the handler against a local Supabase without serving the function.
import {
  type AuthError,
  isAuthApiError,
  isAuthSessionMissingError,
  type SupabaseClient,
} from "@supabase/supabase-js";
import { type Caller, type Deps, RECEIPTS_BUCKET } from "./handler.ts";

// What the function needs from `admin.auth.getUser`. Kept in sync with prices/auth.ts.
export type UserLookup = (
  token: string,
) => Promise<{ data: { user: { id: string } | null }; error: AuthError | null }>;

const SERVER_ERROR_MIN_STATUS = 500;
const TOO_MANY_REQUESTS_STATUS = 429;

// Auth answered that the token is bad (an AuthApiError with a 4xx status) or Auth did not answer.
// Only the first is a verdict: network errors, gateway pages, 5xx and 429 are not.
// A revoked session (AuthSessionMissingError, GoTrue session_not_found, 400) is a bad token as well.
// Kept in sync with prices/auth.ts.
function isAuthUnavailable(error: AuthError): boolean {
  if (isAuthSessionMissingError(error)) return false;
  return (
    !isAuthApiError(error) ||
    error.status >= SERVER_ERROR_MIN_STATUS ||
    error.status === TOO_MANY_REQUESTS_STATUS
  );
}

// Only signed-in users; an anon key has no user and is rejected here.
export function createGetCaller(lookup: UserLookup): (req: Request) => Promise<Caller> {
  return async (req) => {
    const token = req.headers.get("Authorization")?.replace(/^Bearer /i, "");
    if (!token) return { kind: "unauthorized" };
    let result: Awaited<ReturnType<UserLookup>>;
    try {
      result = await lookup(token);
    } catch (error) {
      console.error(`Auth lookup failed: ${error instanceof Error ? error.message : error}`);
      return { kind: "unavailable" };
    }
    const { data, error } = result;
    if (error && isAuthUnavailable(error)) {
      console.error(`Auth unavailable: ${error.message}`);
      return { kind: "unavailable" };
    }
    // GoTrue answers a valid JWT whose user was deleted with error code "user_not_found".
    // Expired or invalid tokens are other 4xx errors and must not look like a deletion.
    if (isAuthApiError(error) && error.code === "user_not_found") return { kind: "deleted" };
    if (error || !data.user) return { kind: "unauthorized" };
    return { kind: "user", userId: data.user.id };
  };
}

export function createDeps(admin: SupabaseClient): Deps {
  const bucket = admin.storage.from(RECEIPTS_BUCKET);
  return {
    getCaller: createGetCaller((token) => admin.auth.getUser(token)),
    storage: {
      list: async (folder, offset, limit) => {
        // Sorted, so the pages are stable while paging with offsets.
        const sortBy = { column: "name", order: "asc" };
        const { data, error } = await bucket.list(folder, { limit, offset, sortBy });
        if (error) throw error;
        // Folders are virtual in Supabase Storage and come back without an id (null or missing).
        return data.map((entry) => ({ name: entry.name, isFolder: entry.id == null }));
      },
      remove: async (paths) => {
        const { error } = await bucket.remove(paths);
        if (error) throw error;
      },
    },
    deleteUser: async (userId) => {
      const { error } = await admin.auth.admin.deleteUser(userId);
      if (error) throw error;
    },
  };
}
