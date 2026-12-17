// Runs the handler with the real adapters against a local Supabase (`npx supabase start`).
// Skipped without the env variables (e.g. in CI, which has no Supabase for the Deno job) and for any
// host other than localhost, so it never creates or deletes users in the cloud:
//   SUPABASE_URL=http://127.0.0.1:54321 SUPABASE_ANON_KEY=... SUPABASE_SERVICE_ROLE_KEY=... \
//   deno test --allow-env --allow-net --allow-read
import { deepStrictEqual, equal } from "node:assert/strict";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createDeps } from "./admin.ts";
import { createHandler } from "./handler.ts";

const url = Deno.env.get("SUPABASE_URL");
const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const isLocal = url !== undefined && ["127.0.0.1", "localhost"].includes(new URL(url).hostname);
const PHOTO = new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xd9])], { type: "image/jpeg" });

type TestUser = { id: string; token: string; client: SupabaseClient };

async function createUser(admin: SupabaseClient, label: string): Promise<TestUser> {
  const email = `delete-${label}-${crypto.randomUUID()}@example.test`;
  const password = crypto.randomUUID();
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw created.error;
  const client = createClient(url!, anonKey!, options);
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return { id: data.user.id, token: data.session.access_token, client };
}

// One vehicle with one refueling and its photo, uploaded as the user (RLS and Storage policies).
async function addRefuelingWithPhoto(user: TestUser): Promise<void> {
  const vehicle = await user.client
    .from("vehicles")
    .insert({ name: "Test", fuel_type: "e5", initial_odometer_km: 0, tank_capacity_ml: 50000 })
    .select("id")
    .single();
  if (vehicle.error) throw vehicle.error;
  const refueling = await user.client
    .from("refuelings")
    .insert({
      vehicle_id: vehicle.data.id,
      refueled_on: "2026-12-01",
      volume_ml: 40000,
      price_per_liter_tenth_cents: 1749,
      total_cents: 6996,
      odometer_km: 500,
      station_name: "Test",
    })
    .select("id")
    .single();
  if (refueling.error) throw refueling.error;
  const path = `${user.id}/${refueling.data.id}.jpg`;
  const upload = await user.client.storage.from("receipts").upload(path, PHOTO);
  if (upload.error) throw upload.error;
}

async function countRows(admin: SupabaseClient, userId: string) {
  const vehicles = await admin.from("vehicles").select("id").eq("user_id", userId);
  const profiles = await admin.from("profiles").select("id").eq("id", userId);
  const ids = (vehicles.data ?? []).map((v) => v.id);
  const refuelings = await admin.from("refuelings").select("id").in("vehicle_id", ids);
  return [vehicles.data?.length, profiles.data?.length, refuelings.data?.length];
}

// Best effort, so a failed assertion leaves no test users or photos behind.
async function cleanUp(admin: SupabaseClient, users: TestUser[]): Promise<void> {
  for (const { id } of users) {
    const folders = [id, `${id}/old`];
    const paths = (
      await Promise.all(folders.map((f) => listPhotos(admin, f).catch(() => [])))
    ).flatMap((names, i) => names.map((name) => `${folders[i]}/${name}`));
    if (paths.length > 0) await admin.storage.from("receipts").remove(paths);
    await admin.auth.admin.deleteUser(id);
  }
}

async function listPhotos(admin: SupabaseClient, folder: string): Promise<string[]> {
  const { data, error } = await admin.storage.from("receipts").list(folder);
  if (error) throw error;
  return data.map((entry) => entry.name);
}

Deno.test({
  name: "deletes A's rows, photos and account, B stays untouched",
  ignore: !isLocal || !anonKey || !serviceKey,
  fn: async () => {
    const admin = createClient(url!, serviceKey!, options);
    const users: TestUser[] = [];
    try {
      const a = await createUser(admin, "a");
      users.push(a);
      const b = await createUser(admin, "b");
      users.push(b);
      await addRefuelingWithPhoto(a);
      await addRefuelingWithPhoto(b);
      // Orphaned photos without a refueling (ADR 0025), one of them in a subfolder.
      for (const name of ["orphan.jpg", "old/orphan.jpg"]) {
        const upload = await admin.storage.from("receipts").upload(`${a.id}/${name}`, PHOTO);
        if (upload.error) throw upload.error;
      }
      const handle = createHandler(createDeps(admin));
      const post = (token: string) =>
        new Request("http://local/delete-account", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        });

      equal((await handle(post(anonKey!))).status, 401);
      const res = await handle(post(a.token));
      equal(res.status, 200);
      deepStrictEqual(await res.json(), { deleted: true });
      // Retry after a lost 200: A's JWT is still valid, but the user is gone.
      const retry = await handle(post(a.token));
      equal(retry.status, 410);
      deepStrictEqual(await retry.json(), { error: "already_deleted" });
      // An invalid token stays a 401 and never looks like a deletion.
      equal((await handle(post("not-a-jwt"))).status, 401);

      deepStrictEqual(await countRows(admin, a.id), [0, 0, 0]);
      deepStrictEqual(await listPhotos(admin, a.id), []);
      deepStrictEqual(await listPhotos(admin, `${a.id}/old`), []);
      equal((await admin.auth.admin.getUserById(a.id)).data.user, null);

      deepStrictEqual(await countRows(admin, b.id), [1, 1, 1]);
      equal((await listPhotos(admin, b.id)).length, 1);
    } finally {
      await cleanUp(admin, users);
    }
  },
});
