import { SendError, type SendErrorCode, sendErrorCodeOf, toSendErrorCode } from "./sendError";

const ALL_CODES: SendErrorCode[] = [
  "odometerDuplicateSameDay",
  "network",
  "rejected",
  "gone",
  "foreignUser",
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
