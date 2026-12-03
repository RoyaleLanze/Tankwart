import { deepStrictEqual, equal, rejects } from "node:assert/strict";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createPostgresRateLimiter } from "./rate_limit.ts";

const fakeClient = (result: { data: unknown; error: { message: string } | null }) =>
  ({ rpc: () => Promise.resolve(result) }) as unknown as SupabaseClient;

Deno.test("the Postgres rate limiter throws on unusable RPC results", async () => {
  const results = [
    { data: null, error: { message: "permission denied" } },
    { data: null, error: null },
    { data: "3", error: null },
  ];
  for (const result of results) {
    const limiter = createPostgresRateLimiter(fakeClient(result));
    await rejects(limiter.hit("u", new Date()));
    await rejects(limiter.hitGlobal(new Date()));
  }
});

Deno.test("the Postgres rate limiter calls one SQL function per counter", async () => {
  const rpcs: unknown[] = [];
  const client = {
    rpc: (fn: string, args: unknown) => {
      rpcs.push([fn, args]);
      return Promise.resolve({ data: 7, error: null });
    },
  } as unknown as SupabaseClient;
  const limiter = createPostgresRateLimiter(client);
  const windowStart = new Date("2026-12-03T12:00:00Z");
  equal(await limiter.hit("u", windowStart), 7);
  equal(await limiter.hitGlobal(windowStart), 7);
  deepStrictEqual(rpcs, [
    ["hit_price_rate_limit", { p_user_id: "u", p_window_start: "2026-12-03T12:00:00.000Z" }],
    ["hit_price_rate_limit_global", { p_window_start: "2026-12-03T12:00:00.000Z" }],
  ]);
});
