import {
  MAX_SESSION_RETRIES,
  SendError,
  type SendErrorCode,
  sendErrorCodeOf,
  shouldRetrySend,
  toSendErrorCode,
} from "./sendError";

const ALL_CODES: SendErrorCode[] = [
  "odometerDuplicateSameDay",
  "network",
  "rejected",
  "gone",
  "foreignUser",
  "sessionExpired",
  "differs",
];

describe("SendError", () => {
  it("keeps only the code when stored as JSON", () => {
    expect(JSON.stringify(new SendError("rejected"))).toBe('{"code":"rejected"}');
  });
});

describe("toSendErrorCode", () => {
  it.each([
    ["a lost request", { code: "", message: "Network request failed" }, "network"],
    ["a thrown TypeError", new TypeError("Network request failed"), "network"],
    ["a check violation", { code: "23514", message: "check" }, "rejected"],
    ["missing rights", { code: "42501", message: "rls" }, "rejected"],
    [
      "the same odometer on the same day",
      { code: "23505", message: 'violates "refuelings_vehicle_day_odometer_key"' },
      "odometerDuplicateSameDay",
    ],
    ["a send error", new SendError("foreignUser"), "foreignUser"],
    ["an invalid JWT", { code: "PGRST301", message: "jwt" }, "sessionExpired"],
    ["an expired JWT", { code: "PGRST303", message: "JWT expired" }, "sessionExpired"],
    [
      "a refused session renewal",
      { name: "AuthApiError", code: "refresh_token_not_found", status: 400 },
      "sessionExpired",
    ],
    // A rate limit refuses nothing: sent again later without limit, no "sign in again".
    [
      "a rate-limited session renewal (429)",
      { name: "AuthApiError", code: "over_request_rate_limit", status: 429 },
      "network",
    ],
    ["a rate-limited request to the database (429)", { code: "", status: 429 }, "network"],
    ["a renewal without network", { name: "AuthRetryableFetchError", status: 0 }, "network"],
  ])("%s -> %s", (_case, error, expected) => {
    expect(toSendErrorCode(error)).toBe(expected);
  });

  it("maps a missing row (PGRST116) to gone", () => {
    expect(toSendErrorCode({ code: "PGRST116", message: "0 rows" })).toBe("gone");
  });

  it.each([null, undefined])("maps %p to network", (error) => {
    expect(toSendErrorCode(error)).toBe("network");
  });

  it("reads the day-odometer constraint even if the message names the primary key too", () => {
    const error = {
      code: "23505",
      message: "refuelings_pkey refuelings_vehicle_day_odometer_key",
    };
    expect(toSendErrorCode(error)).toBe("odometerDuplicateSameDay");
  });

  // Pinned: a stored error must be read with sendErrorCodeOf. Here its code is just an unknown
  // server code, so even a stored foreignUser would be "rejected", never silently trusted.
  it("treats an already stored { code } as an unknown server answer: rejected", () => {
    expect(toSendErrorCode({ code: "sessionExpired" })).toBe("rejected");
    expect(toSendErrorCode(JSON.parse(JSON.stringify(new SendError("network"))))).toBe("rejected");
  });
});

describe("sendErrorCodeOf", () => {
  it.each(ALL_CODES)("reads %s from a send error and after a JSON round trip", (code) => {
    const parsed: unknown = JSON.parse(JSON.stringify(new SendError(code)));
    expect(parsed).not.toBeInstanceOf(SendError);
    expect(sendErrorCodeOf(new SendError(code))).toBe(code);
    expect(sendErrorCodeOf(parsed)).toBe(code);
  });

  it.each<[string, unknown]>([
    ["an unknown code", { code: "foo" }],
    ["an empty code", { code: "" }],
    ["a PostgREST code", { code: "PGRST116" }],
    ["a Postgres code", { code: "23505" }],
    ["a number code", { code: 42 }],
    ["an inherited property name", { code: "toString" }],
    ["no code", { message: "x" }],
    ["an Error", new Error("x")],
    ["an object without prototype", Object.create(null)],
    ["a string", "network"],
    ["undefined", undefined],
    ["null", null],
  ])("is null for %s", (_case, error) => {
    expect(sendErrorCodeOf(error)).toBeNull();
  });
});

describe("shouldRetrySend", () => {
  /** A send error as it comes back from the stored cache: a plain object. */
  const stored = (code: SendErrorCode): unknown => JSON.parse(JSON.stringify(new SendError(code)));

  it("always retries a lost request, also when stored as JSON", () => {
    expect(shouldRetrySend(0, new SendError("network"))).toBe(true);
    expect(shouldRetrySend(1000, stored("network"))).toBe(true);
  });

  it("retries an expired session up to the limit, also when stored as JSON", () => {
    expect(shouldRetrySend(MAX_SESSION_RETRIES - 1, stored("sessionExpired"))).toBe(true);
    expect(shouldRetrySend(MAX_SESSION_RETRIES, stored("sessionExpired"))).toBe(false);
  });

  it.each(["rejected", "gone", "odometerDuplicateSameDay", "foreignUser", "differs"] as const)(
    "never retries %s",
    (code) => {
      expect(shouldRetrySend(0, new SendError(code))).toBe(false);
      expect(shouldRetrySend(0, stored(code))).toBe(false);
    },
  );

  it.each<[string, unknown]>([
    ["an error that is no send error", { code: "", message: "Network request failed" }],
    ["null", null],
    ["undefined", undefined],
  ])("never retries %s", (_case, error) => {
    expect(shouldRetrySend(0, error)).toBe(false);
  });
});
