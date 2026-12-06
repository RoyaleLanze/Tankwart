import {
  MAX_SEND_RETRIES,
  SendError,
  sendErrorCodeOf,
  shouldRetrySend,
  toSendErrorCode,
} from "./sendError";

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
  it("keeps only the code when stored as JSON", () => {
    expect(JSON.stringify(new SendError("rejected"))).toBe('{"code":"rejected"}');
  });

  it("reads the code of a send error and of one read back from storage", () => {
    expect(sendErrorCodeOf(new SendError("network"))).toBe("network");
    expect(sendErrorCodeOf(JSON.parse('{"code":"odometerDuplicateSameDay"}'))).toBe(
      "odometerDuplicateSameDay",
    );
  });

  it("is null for other errors, also those with a code", () => {
    expect(sendErrorCodeOf({ code: "23514", message: "check" })).toBeNull();
    expect(sendErrorCodeOf(new Error("x"))).toBeNull();
    expect(sendErrorCodeOf(null)).toBeNull();
  });
});

describe("shouldRetrySend", () => {
  it("retries a lost request up to the limit", () => {
    const network = new SendError("network");
    expect(shouldRetrySend(0, network)).toBe(true);
    expect(shouldRetrySend(MAX_SEND_RETRIES - 1, network)).toBe(true);
    expect(shouldRetrySend(MAX_SEND_RETRIES, network)).toBe(false);
  });

  it.each(["rejected", "gone", "odometerDuplicateSameDay", "foreignUser"] as const)(
    "never retries %s",
    (code) => {
      expect(shouldRetrySend(0, new SendError(code))).toBe(false);
    },
  );
});
