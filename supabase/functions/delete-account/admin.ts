// Supabase adapters for the handler, all with the service-role client. Kept out of index.ts so the
// integration test can run the handler against a local Supabase without serving the function.
import type { SupabaseClient } from "@supabase/supabase-js";
import { type Deps, RECEIPTS_BUCKET } from "./handler.ts";

export function createDeps(admin: SupabaseClient): Deps {
  const bucket = admin.storage.from(RECEIPTS_BUCKET);
  return {
    // Only signed-in users; an anon key has no user and is rejected here.
    getUserId: async (req) => {
      const token = req.headers.get("Authorization")?.replace(/^Bearer /i, "");
      if (!token) return null;
      const { data, error } = await admin.auth.getUser(token);
      return error ? null : (data.user?.id ?? null);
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
