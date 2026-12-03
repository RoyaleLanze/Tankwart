// Rate-limit counters in the tables public.price_rate_limit (per user) and
// public.price_rate_limit_global (all users), each counted by one SQL function.
// Like the cache they need the service role; app users may not execute the functions.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { RateLimiter } from "./handler.ts";

export function createPostgresRateLimiter(client: SupabaseClient): RateLimiter {
  async function count(fn: string, args: Record<string, string>): Promise<number> {
    const { data, error } = await client.rpc(fn, args);
    if (error) throw new Error(`Rate limit check failed: ${error.message}`);
    if (typeof data !== "number") throw new Error("Rate limit check returned no count");
    return data;
  }
  return {
    hit: (userId, windowStart) =>
      count("hit_price_rate_limit", {
        p_user_id: userId,
        p_window_start: windowStart.toISOString(),
      }),
    hitGlobal: (windowStart) =>
      count("hit_price_rate_limit_global", { p_window_start: windowStart.toISOString() }),
  };
}
