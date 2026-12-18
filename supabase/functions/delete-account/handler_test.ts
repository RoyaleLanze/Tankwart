// Run with: deno test supabase/functions/delete-account
import { deepStrictEqual, equal } from "node:assert/strict";
import { createHandler, type Deps, PAGE_SIZE } from "./handler.ts";

const USER_ID = "aaaaaaaa-0000-0000-0000-000000000000";

// In-memory bucket: object paths, listed like the Storage API (direct children, folders virtual).
function setup(paths: string[], overrides: Partial<Deps> = {}) {
  const objects = new Set(paths);
  const calls: string[] = [];
  const deps: Deps = {
    getCaller: () => Promise.resolve({ kind: "user", userId: USER_ID }),
    storage: {
      list: (folder, offset, limit) => {
        calls.push(`list ${folder} ${offset}`);
        const children = new Map<string, boolean>();
        for (const path of objects) {
          if (!path.startsWith(`${folder}/`)) continue;
          const [name, ...rest] = path.slice(folder.length + 1).split("/");
          children.set(name, rest.length > 0);
        }
        const entries = [...children].sort().map(([name, isFolder]) => ({ name, isFolder }));
        return Promise.resolve(entries.slice(offset, offset + limit));
      },
      remove: (removed) => {
        calls.push(`remove ${removed.length}`);
        for (const path of removed) objects.delete(path);
        return Promise.resolve();
      },
    },
    deleteUser: (userId) => {
      calls.push(`deleteUser ${userId}`);
      return Promise.resolve();
    },
    ...overrides,
  };
  return { handle: createHandler(deps), deps, objects, calls };
}

const post = () => new Request("http://local/delete-account", { method: "POST" });

Deno.test("rejects requests without a valid user token and deletes nothing", async () => {
  const { handle, objects, calls } = setup([`${USER_ID}/a.jpg`], {
    getCaller: () => Promise.resolve({ kind: "unauthorized" }),
  });
  const res = await handle(post());
  equal(res.status, 401);
  deepStrictEqual(await res.json(), { error: "unauthorized" });
  equal(objects.size, 1);
  deepStrictEqual(calls, []);
});

Deno.test("answers 410 when the user is already deleted and deletes nothing", async () => {
  const { handle, calls } = setup([], { getCaller: () => Promise.resolve({ kind: "deleted" }) });
  const res = await handle(post());
  equal(res.status, 410);
  deepStrictEqual(await res.json(), { error: "already_deleted" });
  deepStrictEqual(calls, []);
});

Deno.test("rejects non-POST requests", async () => {
  const { handle, calls } = setup([]);
  for (const method of ["GET", "DELETE"]) {
    const res = await handle(new Request("http://local/delete-account", { method }));
    equal(res.status, 405);
  }
  deepStrictEqual(calls, []);
});

Deno.test("deletes the photos first, then the user", async () => {
  const other = "bbbbbbbb-0000-0000-0000-000000000000/c.jpg";
  const { handle, objects, calls } = setup([`${USER_ID}/a.jpg`, `${USER_ID}/b.jpg`, other]);
  const res = await handle(post());
  equal(res.status, 200);
  deepStrictEqual(await res.json(), { deleted: true });
  deepStrictEqual([...objects], [other]);
  deepStrictEqual(calls, [`list ${USER_ID} 0`, "remove 2", `deleteUser ${USER_ID}`]);
});

Deno.test("deletes files in subfolders too", async () => {
  const paths = [`${USER_ID}/a.jpg`, `${USER_ID}/old/b.jpg`, `${USER_ID}/old/x/c.jpg`];
  const { handle, objects } = setup(paths);
  equal((await handle(post())).status, 200);
  equal(objects.size, 0);
});

Deno.test("pages through more objects than one list call returns", async () => {
  const count = PAGE_SIZE * 2 + 1;
  const paths = Array.from(
    { length: count },
    (_, i) => `${USER_ID}/${String(i).padStart(5, "0")}.jpg`,
  );
  const { handle, objects, calls } = setup(paths);
  equal((await handle(post())).status, 200);
  equal(objects.size, 0);
  deepStrictEqual(calls, [
    `list ${USER_ID} 0`,
    `list ${USER_ID} ${PAGE_SIZE}`,
    `list ${USER_ID} ${PAGE_SIZE * 2}`,
    `remove ${PAGE_SIZE}`,
    `remove ${PAGE_SIZE}`,
    "remove 1",
    `deleteUser ${USER_ID}`,
  ]);
});

Deno.test("works without any photos", async () => {
  const { handle, calls } = setup([]);
  equal((await handle(post())).status, 200);
  deepStrictEqual(calls, [`list ${USER_ID} 0`, `deleteUser ${USER_ID}`]);
});

Deno.test("a failing photo deletion keeps the account", async () => {
  const { deps, calls } = setup([`${USER_ID}/a.jpg`]);
  const remove = () => Promise.reject(new Error("storage down"));
  const handle = createHandler({ ...deps, storage: { ...deps.storage, remove } });
  const res = await handle(post());
  equal(res.status, 500);
  deepStrictEqual(await res.json(), { error: "delete_failed" });
  deepStrictEqual(calls, [`list ${USER_ID} 0`]);
});

Deno.test("a failing listing keeps the account", async () => {
  const deleted: string[] = [];
  const { handle } = setup([], {
    storage: {
      list: () => Promise.reject(new Error("storage down")),
      remove: () => Promise.resolve(),
    },
    deleteUser: (userId) => Promise.resolve(void deleted.push(userId)),
  });
  equal((await handle(post())).status, 500);
  deepStrictEqual(deleted, []);
});

Deno.test("a failing user deletion is a 500", async () => {
  const { handle } = setup([], { deleteUser: () => Promise.reject(new Error("auth down")) });
  const res = await handle(post());
  equal(res.status, 500);
  deepStrictEqual(await res.json(), { error: "delete_failed" });
});
