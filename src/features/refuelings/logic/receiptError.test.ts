import { ReceiptError, receiptErrorCode } from "./receiptError";

describe("receiptErrorCode", () => {
  it("maps 413 to receiptTooLarge", () => {
    expect(receiptErrorCode({ status: 413, statusCode: "413" })).toBe("receiptTooLarge");
  });

  it("maps a missing object to receiptNotFound, also when status is 400 and only the body says 404", () => {
    expect(receiptErrorCode({ status: 400, statusCode: "404" })).toBe("receiptNotFound");
    expect(receiptErrorCode({ status: 404 })).toBe("receiptNotFound");
  });

  it("maps a policy or file type refusal to rejected", () => {
    expect(receiptErrorCode({ status: 403, statusCode: "403" })).toBe("rejected");
    expect(receiptErrorCode({ status: 415, statusCode: "415" })).toBe("rejected");
  });

  it("treats errors without a status as network: fetch failure, timeout, unknown values", () => {
    const timeout = Object.assign(new Error("Request timed out"), { name: "AbortError" });
    expect(receiptErrorCode(timeout)).toBe("network");
    expect(receiptErrorCode(new TypeError("Network request failed"))).toBe("network");
    expect(receiptErrorCode("boom")).toBe("network");
    expect(receiptErrorCode(null)).toBe("network");
  });

  it("treats 408, 429 and 5xx as network, so the user can retry", () => {
    for (const status of [408, 429, 500, 503]) {
      expect(receiptErrorCode({ status, statusCode: String(status) })).toBe("network");
    }
  });

  it("maps every other 4xx, an expired session (401) included, to rejected", () => {
    for (const status of [400, 401, 403, 409, 422]) {
      expect(receiptErrorCode({ status, statusCode: String(status) })).toBe("rejected");
    }
  });

  it("maps database rule violations and a missing row to rejected", () => {
    expect(receiptErrorCode({ code: "23514", message: "check violated" })).toBe("rejected");
    expect(receiptErrorCode({ code: "PGRST116", message: "no row" })).toBe("rejected");
  });

  it("classifies a database error without an HTTP status by its code", () => {
    expect(receiptErrorCode({ code: "42501" })).toBe("rejected");
    expect(receiptErrorCode({ code: "PGRST301" })).toBe("rejected");
    expect(receiptErrorCode({ code: "" })).toBe("network");
  });

  // Decided: any server code is an answer, so a passing problem is rejected too ("try again later").
  it.each(["08006", "57014"])("maps the passing database error %s to rejected", (code) => {
    expect(receiptErrorCode({ code })).toBe("rejected");
  });

  // Open product question: an expired session (401) without a database code reads as network.
  it("maps a 401 given as `status` with a message but no code to rejected", () => {
    expect(receiptErrorCode({ status: 401, message: "x" })).toBe("rejected");
  });
});

describe("ReceiptError", () => {
  it("carries the code and the original error", () => {
    const cause = new Error("boom");
    const error = new ReceiptError("network", cause);
    expect(error).toBeInstanceOf(Error);
    expect(error.code).toBe("network");
    expect(error.cause).toBe(cause);
  });
});
