// Request handling for the delete-account function (ADR 0025): auth, receipt photos, then the user.
// All IO is injected, so the Deno unit tests run without network or database.

// Objects per list call and per delete call. The Storage API returns at most this many per page,
// so the listing pages through with offsets until a page comes back short.
export const PAGE_SIZE = 1000;
export const RECEIPTS_BUCKET = "receipts";

export type StorageEntry = { name: string; isFolder: boolean };

export interface ReceiptStorage {
  // One page of the direct children of a folder ('<uid>' or '<uid>/sub').
  list(folder: string, offset: number, limit: number): Promise<StorageEntry[]>;
  // Deletes the given full object paths.
  remove(paths: string[]): Promise<void>;
}

// Who sent the request. "deleted" means the token was valid but its user no longer exists,
// e.g. a retry after a lost 200. "unavailable" means Auth did not answer (network, 5xx): nothing is
// known about the user, so nothing may be deleted and it must not look like "deleted" either.
// Any other failure is "unauthorized" (the token is bad).
export type Caller =
  | { kind: "user"; userId: string }
  | { kind: "deleted" }
  | { kind: "unauthorized" }
  | { kind: "unavailable" };

export type Deps = {
  // Resolves the caller from the JWT in the Authorization header.
  getCaller: (req: Request) => Promise<Caller>;
  storage: ReceiptStorage;
  // Deletes the auth user; the tables follow via ON DELETE CASCADE.
  deleteUser: (userId: string) => Promise<void>;
};

export function createHandler(deps: Deps): (req: Request) => Promise<Response> {
  return async (req) => {
    if (req.method !== "POST") return jsonResponse(405, { error: "methodNotAllowed" });
    // The id comes only from the token, never from the request, so users can only delete themselves.
    const caller = await deps.getCaller(req);
    // 410 only when GoTrue confirms the user is gone; the app treats it as success and signs out.
    if (caller.kind === "deleted") return jsonResponse(410, { error: "already_deleted" });
    if (caller.kind === "unauthorized") return jsonResponse(401, { error: "unauthorized" });
    // The token may be fine, so not 401: the app would show "session expired" for a short outage.
    if (caller.kind === "unavailable") return jsonResponse(503, { error: "auth_unavailable" });
    const { userId } = caller;
    try {
      // Photos first: if this fails, the account stays and the user can retry.
      // The other way round, photos without an owner would be left that nobody can delete.
      await deleteFolder(deps.storage, userId);
      await deps.deleteUser(userId);
      return jsonResponse(200, { deleted: true });
    } catch (error) {
      console.error(`Account deletion failed: ${error instanceof Error ? error.message : error}`);
      return jsonResponse(500, { error: "delete_failed" });
    }
  };
}

// Lists everything first and deletes afterwards, so deleting cannot shift the list offsets.
async function deleteFolder(storage: ReceiptStorage, folder: string): Promise<void> {
  const paths = await listFilesRecursively(storage, folder);
  for (let i = 0; i < paths.length; i += PAGE_SIZE) {
    await storage.remove(paths.slice(i, i + PAGE_SIZE));
  }
}

// The app only writes '<uid>/<id>.jpg', but the folder is walked fully, subfolders included.
async function listFilesRecursively(storage: ReceiptStorage, folder: string): Promise<string[]> {
  const files: string[] = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const page = await storage.list(folder, offset, PAGE_SIZE);
    for (const entry of page) {
      const path = `${folder}/${entry.name}`;
      if (entry.isFolder) files.push(...(await listFilesRecursively(storage, path)));
      else files.push(path);
    }
    if (page.length < PAGE_SIZE) return files;
  }
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
