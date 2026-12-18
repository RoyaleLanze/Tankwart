// Run with: deno test supabase/functions/delete-account
import { deepStrictEqual, equal } from "node:assert/strict";
import {
  AuthApiError,
  type AuthError,
  AuthRetryableFetchError,
  AuthSessionMissingError,
  AuthUnknownError,
} from "@supabase/supabase-js";
import { createGetCaller, type UserLookup } from "./admin.ts";
import { createHandler } from "./handler.ts";

const USER_ID = "aaaaaaaa-0000-0000-0000-000000000000";

const withToken = (token?: string) =>
  new Request("http://local/delete-account", {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

const failing =
  (error: AuthError): UserLookup =>
  () =>
    Promise.resolve({ data: { user: null }, error });

Deno.test("a valid token is the user", async () => {
  const getCaller = createGetCaller(() =>
    Promise.resolve({ data: { user: { id: USER_ID } }, error: null }),
  );
  deepStrictEqual(await getCaller(withToken("jwt")), { kind: "user", userId: USER_ID });
});

Deno.test("without a token Auth is not asked and the caller is unauthorized", async () => {
  const getCaller = createGetCaller(() => Promise.reject(new Error("must not be called")));
  deepStrictEqual(await getCaller(withToken()), { kind: "unauthorized" });
});

Deno.test("user_not_found is deleted", async () => {
  const gone = new AuthApiError("User from sub claim does not exist", 403, "user_not_found");
  deepStrictEqual(await createGetCaller(failing(gone))(withToken("jwt")), { kind: "deleted" });
});

Deno.test("an invalid or expired token is unauthorized, whatever the other 4xx code", async () => {
  const errors = [
    new AuthApiError("invalid JWT", 401, "bad_jwt"),
    new AuthApiError("token expired", 403, "session_expired"),
    new AuthApiError("bad request", 400, undefined),
    new AuthSessionMissingError(),
  ];
  for (const error of errors) {
    const caller = await createGetCaller(failing(error))(withToken("jwt"));
    deepStrictEqual(caller, { kind: "unauthorized" }, error.message);
  }
});

Deno.test("an Auth outage is unavailable, never deleted or unauthorized", async () => {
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
    deepStrictEqual(await createGetCaller(lookup)(withToken("jwt")), { kind: "unavailable" });
  }
});

Deno.test("handler: Auth outage is 503 auth_unavailable and deletes nothing", async () => {
  const unused = () => Promise.reject(new Error("must not be used"));
  const handle = createHandler({
    getCaller: createGetCaller(failing(new AuthRetryableFetchError("fetch failed", 0))),
    storage: { list: unused, remove: unused },
    deleteUser: unused,
  });
  const res = await handle(withToken("jwt"));
  equal(res.status, 503);
  deepStrictEqual(await res.json(), { error: "auth_unavailable" });
});
