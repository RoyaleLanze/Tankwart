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

export type Deps = {
  // The signed-in user's id from the JWT, or null without a valid user token.
  getUserId: (req: Request) => Promise<string | null>;
  storage: ReceiptStorage;
  // Deletes the auth user; the tables follow via ON DELETE CASCADE.
  deleteUser: (userId: string) => Promise<void>;
};

export function createHandler(deps: Deps): (req: Request) => Promise<Response> {
  return async (req) => {
    if (req.method !== "POST") return jsonResponse(405, { error: "methodNotAllowed" });
    // The id comes only from the token, never from the request, so users can only delete themselves.
    const userId = await deps.getUserId(req);
    if (!userId) return jsonResponse(401, { error: "unauthorized" });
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
