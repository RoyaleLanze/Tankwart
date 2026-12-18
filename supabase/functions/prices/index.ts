// Edge Function "prices": the only way from the app to Tankerkönig (ADR 0005).
// Secrets: TANKERKOENIG_API_KEY (real prices) or PRICES_MOCK=true (fixed sample prices).
import { createClient } from "@supabase/supabase-js";
import { createGetUserId } from "./auth.ts";
import { createPostgresCache } from "./cache.ts";
import { createHandler } from "./handler.ts";
import { createPostgresRateLimiter } from "./rate_limit.ts";

const admin = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
  { auth: { persistSession: false } },
);

Deno.serve(
  createHandler({
    getUserId: createGetUserId((token) => admin.auth.getUser(token)),
    cache: createPostgresCache(admin),
    rateLimiter: createPostgresRateLimiter(admin),
    fetch,
    apiKey: Deno.env.get("TANKERKOENIG_API_KEY"),
    mock: Deno.env.get("PRICES_MOCK") === "true",
    now: () => new Date(),
  }),
);
