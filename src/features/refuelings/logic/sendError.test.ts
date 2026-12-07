import {
  MAX_SEND_RETRIES,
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
    ["a renewal without network", { name: "AuthRetryableFetchError", status: 0 }, "network"],
  ])("%s -> %s", (_case, error, expected) => {
    expect(toSendErrorCode(error)).toBe(expected);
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
  it("retries a lost request up to the limit", () => {
    const network = new SendError("network");
    expect(shouldRetrySend(0, network)).toBe(true);
    expect(shouldRetrySend(MAX_SEND_RETRIES - 1, network)).toBe(true);
    expect(shouldRetrySend(MAX_SEND_RETRIES, network)).toBe(false);
  });

  it("keeps retrying an expired session, also when stored as JSON", () => {
    const stored: unknown = JSON.parse(JSON.stringify(new SendError("sessionExpired")));
    expect(shouldRetrySend(MAX_SEND_RETRIES * 10, stored)).toBe(true);
  });

  it.each(["rejected", "gone", "odometerDuplicateSameDay", "foreignUser", "differs"] as const)(
    "never retries %s",
    (code) => {
      expect(shouldRetrySend(0, new SendError(code))).toBe(false);
    },
  );

  it("never retries an error that is no send error", () => {
    expect(shouldRetrySend(0, { code: "", message: "Network request failed" })).toBe(false);
  });
});
