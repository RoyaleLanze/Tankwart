// Resolves the signed-in user from the Authorization header. Kept out of index.ts so the Deno
// tests can run it with a fake lookup instead of a real Supabase Auth.
import { type AuthError, isAuthApiError, isAuthSessionMissingError } from "@supabase/supabase-js";

// Auth could not answer (network, 5xx, 429). The caller must fail closed, but not as "unauthorized":
// the token may be fine, and a 401 makes the app sign the user out.
export class AuthUnavailableError extends Error {
  constructor(cause: unknown) {
    super("Auth service unavailable", { cause });
  }
}

// What the function needs from `admin.auth.getUser`. Kept in sync with delete-account/admin.ts.
export type UserLookup = (
  token: string,
) => Promise<{ data: { user: { id: string } | null }; error: AuthError | null }>;

const SERVER_ERROR_MIN_STATUS = 500;
const TOO_MANY_REQUESTS_STATUS = 429;

// Auth answered that the token is bad (an AuthApiError with a 4xx status) or Auth did not answer.
// Only the first is a reason for 401: network errors, gateway pages and 5xx are no verdict.
// A revoked session (AuthSessionMissingError, GoTrue session_not_found, 400) is a bad token as well.
// Kept in sync with delete-account/admin.ts.
function isAuthUnavailable(error: AuthError): boolean {
  if (isAuthSessionMissingError(error)) return false;
  return (
    !isAuthApiError(error) ||
    error.status >= SERVER_ERROR_MIN_STATUS ||
    error.status === TOO_MANY_REQUESTS_STATUS
  );
}

// Only signed-in users; an anon key has no user and gives null. Throws AuthUnavailableError if
// Auth does not answer.
export function createGetUserId(lookup: UserLookup): (req: Request) => Promise<string | null> {
  return async (req) => {
    const token = req.headers.get("Authorization")?.replace(/^Bearer /i, "");
    if (!token) return null;
    let result: Awaited<ReturnType<UserLookup>>;
    try {
      result = await lookup(token);
    } catch (error) {
      throw new AuthUnavailableError(error);
    }
    if (result.error) {
      if (isAuthUnavailable(result.error)) throw new AuthUnavailableError(result.error);
      return null;
    }
    return result.data.user?.id ?? null;
  };
}
