import { AuthApiError, AuthRetryableFetchError, type AuthChangeEvent } from "@supabase/supabase-js";

import {
  loadSession,
  loadUserEmail,
  loadUserId,
  signOut,
  subscribeToSessionChanges,
} from "./authApi";

let mockGetSession: Promise<{ data: unknown; error: unknown }> = Promise.resolve({
  data: { session: null },
  error: null,
});
let mockSignOut: Promise<{ error: unknown }> = Promise.resolve({ error: null });
let mockListener: ((event: AuthChangeEvent, session: unknown) => void) | null = null;
const mockUnsubscribe = jest.fn();

jest.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      getSession: () => mockGetSession,
      signOut: () => mockSignOut,
      onAuthStateChange: (listener: (event: AuthChangeEvent, session: unknown) => void) => {
        mockListener = listener;
        return { data: { subscription: { unsubscribe: mockUnsubscribe } } };
      },
    },
  },
}));

const session = { access_token: "token", refresh_token: "refresh" };

beforeEach(() => {
  jest.clearAllMocks();
  mockListener = null;
});

function emit(event: AuthChangeEvent, eventSession: unknown) {
  if (!mockListener) throw new Error("no auth listener registered");
  mockListener(event, eventSession);
}

describe("loadSession", () => {
  it("returns the stored session", async () => {
    mockGetSession = Promise.resolve({ data: { session }, error: null });
    await expect(loadSession()).resolves.toBe(session);
  });

  it("returns null when nobody is signed in", async () => {
    mockGetSession = Promise.resolve({ data: { session: null }, error: null });
    await expect(loadSession()).resolves.toBeNull();
  });

  it("throws the error of a failed renewal instead of reporting signed out", async () => {
    const networkError = { name: "AuthRetryableFetchError", status: 0 };
    mockGetSession = Promise.resolve({ data: { session: null }, error: networkError });
    await expect(loadSession()).rejects.toBe(networkError);
  });
});

describe("loadSession (rejected read)", () => {
  it("rejects when getSession itself rejects", async () => {
    const failure = new Error("storage unavailable");
    mockGetSession = Promise.reject(failure);
    await expect(loadSession()).rejects.toBe(failure);
  });
});

describe("loadUserEmail", () => {
  it("returns the e-mail of the stored session", async () => {
    mockGetSession = Promise.resolve({
      data: { session: { user: { email: "a@example.com" } } },
      error: null,
    });
    await expect(loadUserEmail()).resolves.toBe("a@example.com");
  });

  it("returns null when nobody is signed in", async () => {
    mockGetSession = Promise.resolve({ data: { session: null }, error: null });
    await expect(loadUserEmail()).resolves.toBeNull();
  });

  it("returns null for a user without an e-mail", async () => {
    mockGetSession = Promise.resolve({ data: { session: { user: {} } }, error: null });
    await expect(loadUserEmail()).resolves.toBeNull();
  });
});

describe("loadUserId", () => {
  it("returns the user id of the stored session", async () => {
    mockGetSession = Promise.resolve({ data: { session: { user: { id: "u-1" } } }, error: null });
    await expect(loadUserId()).resolves.toBe("u-1");
  });

  it("returns null when nobody is signed in", async () => {
    mockGetSession = Promise.resolve({ data: { session: null }, error: null });
    await expect(loadUserId()).resolves.toBeNull();
  });
});

describe("signOut", () => {
  it("swallows a network error, the local session is already deleted", async () => {
    mockSignOut = Promise.resolve({ error: new AuthRetryableFetchError("offline", 0) });
    await expect(signOut()).resolves.toBeUndefined();
  });

  it("throws any other error", async () => {
    const failure = new AuthApiError("denied", 403, "not_admin");
    mockSignOut = Promise.resolve({ error: failure });
    await expect(signOut()).rejects.toBe(failure);
  });
});

describe("subscribeToSessionChanges", () => {
  it.each<[string, unknown]>([
    ["a session not renewed offline as null", null],
    ["a valid session", session],
  ])("skips INITIAL_SESSION with %s", (_label, eventSession) => {
    const onChange = jest.fn();
    subscribeToSessionChanges(onChange);
    emit("INITIAL_SESSION", eventSession);
    expect(onChange).not.toHaveBeenCalled();
  });

  it.each<[AuthChangeEvent, unknown]>([
    ["SIGNED_IN", session],
    ["TOKEN_REFRESHED", session],
    ["SIGNED_OUT", null],
  ])("passes on %s", (event, eventSession) => {
    const onChange = jest.fn();
    subscribeToSessionChanges(onChange);
    emit(event, eventSession);
    expect(onChange).toHaveBeenCalledWith(eventSession);
  });

  it("returns a function that ends the subscription", () => {
    subscribeToSessionChanges(jest.fn())();
    expect(mockUnsubscribe).toHaveBeenCalledTimes(1);
  });
});
