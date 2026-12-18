// Edge Function "delete-account": deletes the signed-in user's receipt photos and account (ADR 0025).
// Needs the service-role key, which Supabase provides as a secret; it never reaches the app.
import { createClient } from "@supabase/supabase-js";
import { createDeps } from "./admin.ts";
import { createHandler } from "./handler.ts";

const admin = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
  { auth: { persistSession: false } },
);

Deno.serve(createHandler(createDeps(admin)));
