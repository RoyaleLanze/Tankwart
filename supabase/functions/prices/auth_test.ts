// Run with: deno test supabase/functions/prices
import { deepStrictEqual, equal, rejects } from "node:assert/strict";
import {
  type AuthError,
  AuthApiError,
  AuthRetryableFetchError,
  AuthSessionMissingError,
  AuthUnknownError,
} from "@supabase/supabase-js";
import { AuthUnavailableError, createGetUserId, type UserLookup } from "./auth.ts";
import { createHandler, type Deps } from "./handler.ts";

const USER_ID = "aaaaaaaa-0000-0000-0000-000000000000";

const withToken = (token?: string) =>
  new Request("http://local/prices", {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

const failing =
  (error: AuthError): UserLookup =>
  () =>
    Promise.resolve({ data: { user: null }, error });

Deno.test("returns the user id of a valid token", async () => {
  const tokens: string[] = [];
  const getUserId = createGetUserId((token) => {
    tokens.push(token);
    return Promise.resolve({ data: { user: { id: USER_ID } }, error: null });
  });
  equal(await getUserId(withToken("jwt")), USER_ID);
  deepStrictEqual(tokens, ["jwt"]);
});

Deno.test("without a token Auth is not asked and the answer is null", async () => {
  const getUserId = createGetUserId(() => Promise.reject(new Error("must not be called")));
  equal(await getUserId(withToken()), null);
});

Deno.test("an invalid or expired token is null (401), whatever the 4xx code", async () => {
  const errors = [
    new AuthApiError("invalid JWT", 401, "bad_jwt"),
    new AuthApiError("token expired", 403, "session_expired"),
    new AuthApiError("user gone", 403, "user_not_found"),
    new AuthApiError("bad request", 400, undefined),
    new AuthSessionMissingError(),
  ];
  for (const error of errors) {
    equal(await createGetUserId(failing(error))(withToken("jwt")), null, error.message);
  }
});

Deno.test(
  "Auth outages throw AuthUnavailableError instead of looking like a bad token",
  async () => {
    const outages: UserLookup[] = [
      failing(new AuthRetryableFetchError("fetch failed", 0)),
      failing(new AuthRetryableFetchError("bad gateway", 502)),
      failing(new AuthApiError("internal error", 500, "unexpected_failure")),
      failing(new AuthApiError("overloaded", 503, undefined)),
      failing(new AuthApiError("too many requests", 429, "over_request_rate_limit")),
      failing(new AuthUnknownError("gateway page", new Error("not json"))),
      () => Promise.reject(new TypeError("network down")),
    ];
    for (const lookup of outages) {
      await rejects(() => createGetUserId(lookup)(withToken("jwt")), AuthUnavailableError);
    }
  },
);

Deno.test(
  "handler: Auth outage is 502 upstreamUnavailable, not 401, and nothing else runs",
  async () => {
    const { handle } = setupHandler(
      createGetUserId(failing(new AuthRetryableFetchError("fetch failed", 0))),
    );
    const res = await handle(
      new Request("http://local/prices", {
        method: "POST",
        headers: { Authorization: "Bearer jwt" },
        body: JSON.stringify({ action: "list", lat: 48.1, lng: 11.5, radiusKm: 5 }),
      }),
    );
    equal(res.status, 502);
    deepStrictEqual(await res.json(), { error: "upstreamUnavailable" });
  },
);

Deno.test("handler: an unexpected getUserId failure is 500 internalError", async () => {
  const { handle } = setupHandler(() => Promise.reject(new Error("boom")));
  const res = await handle(withToken("jwt"));
  equal(res.status, 500);
  deepStrictEqual(await res.json(), { error: "internalError" });
});

// Every dependency except getUserId fails the test if it is touched.
function setupHandler(getUserId: Deps["getUserId"]) {
  const unused = () => Promise.reject(new Error("must not be used"));
  const handle = createHandler({
    getUserId,
    cache: { read: unused, write: unused, deleteOlderThan: unused },
    rateLimiter: { hit: unused, hitGlobal: unused },
    fetch: unused,
    apiKey: "key",
    mock: false,
    now: () => new Date(),
  });
  return { handle };
}
