// Supabase adapters for the handler, all with the service-role client. Kept out of index.ts so the
// integration test can run the handler against a local Supabase without serving the function.
import { isAuthApiError, type SupabaseClient } from "@supabase/supabase-js";
import { type Deps, RECEIPTS_BUCKET } from "./handler.ts";

export function createDeps(admin: SupabaseClient): Deps {
  const bucket = admin.storage.from(RECEIPTS_BUCKET);
  return {
    // Only signed-in users; an anon key has no user and is rejected here.
    getCaller: async (req) => {
      const token = req.headers.get("Authorization")?.replace(/^Bearer /i, "");
      if (!token) return { kind: "unauthorized" };
      const { data, error } = await admin.auth.getUser(token);
      // GoTrue answers a valid JWT whose user was deleted with error code "user_not_found".
      // Expired or invalid tokens and outages are other errors and must not look like a deletion.
      if (isAuthApiError(error) && error.code === "user_not_found") return { kind: "deleted" };
      if (error || !data.user) return { kind: "unauthorized" };
      return { kind: "user", userId: data.user.id };
    },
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
