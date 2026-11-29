import { i18n } from "@/lib/i18n";

import { ReceiptError } from "./receiptError";
import { DELETE_ERROR_KEYS, deleteErrorKey, deleteErrorKind } from "./deleteError";

describe("deleteErrorKind", () => {
  it.each([
    ["a data exception", { code: "22003" }],
    ["an integrity violation", { code: "23503" }],
    ["an invalid text representation (class 22)", { code: "22P02" }],
    ["a unique violation (class 23)", { code: "23505" }],
  ])("is rejected for %s", (_name, error) => {
    expect(deleteErrorKind(error)).toBe("rejected");
  });

  it.each([
    ["a permission error (42501)", { code: "42501" }],
    ["a timeout on the server (57014)", { code: "57014" }],
    ["a connection failure (08006)", { code: "08006" }],
    ["a missing row (PGRST116)", { code: "PGRST116" }],
    ["an invalid JWT (PGRST301)", { code: "PGRST301" }],
    ["expired JWT claims (PGRST303)", { code: "PGRST303" }],
  ])("is rejected for %s", (_name, error) => {
    expect(deleteErrorKind(error)).toBe("rejected");
  });

  it.each([
    ["a failed fetch (empty code)", { code: "", message: "Network request failed" }],
    ["a thrown TypeError", new TypeError("Network request failed")],
    ["no code at all", { message: "boom" }],
    ["a string", "boom"],
    ["a number", 42],
    ["null", null],
    ["undefined", undefined],
    ["a numeric code", { code: 23503 }],
    ["a null code", { code: null }],
    ["an undefined code", { code: undefined }],
    ["a plain Error", new Error("x")],
  ])("is network for %s", (_name, error) => {
    expect(deleteErrorKind(error)).toBe("network");
  });

  it("keeps a ReceiptError from a failed offline session read as network", () => {
    expect(deleteErrorKind(new ReceiptError("network"))).toBe("network");
  });

  it("keeps a ReceiptError without a session as rejected", () => {
    expect(deleteErrorKind(new ReceiptError("rejected"))).toBe("rejected");
  });

  // The server answered with its own string code: a Storage answer, not a lost request.
  it("treats a raw Storage error with a string code (AccessDenied) as rejected", () => {
    const storageError = { code: "AccessDenied", status: 403, message: "denied" };
    expect(deleteErrorKind(storageError)).toBe("rejected");
  });

  it("reads the code of an error class instance, as the Supabase client throws it", () => {
    class PostgrestLikeError extends Error {
      code = "23503";
    }
    expect(deleteErrorKind(new PostgrestLikeError("fk violation"))).toBe("rejected");
  });

  it("reports an Error carrying PGRST116 as rejected, since a missing row counts as deleted", () => {
    expect(deleteErrorKind(Object.assign(new Error(), { code: "PGRST116" }))).toBe("rejected");
  });

  // Open product question: an HTTP status alone (no code) is not read, so a 401 counts as network.
  it("reports a 401 without a code as network", () => {
    expect(deleteErrorKind({ status: 401, message: "x" })).toBe("network");
  });
});

describe("deleteErrorKey", () => {
  it("maps each kind to its own key", () => {
    expect(deleteErrorKey({ code: "23503" })).toBe("refuelingForm.deleteFailedRejected");
    expect(deleteErrorKey({ code: "" })).toBe("refuelingForm.deleteFailedNetwork");
  });
});

describe("DELETE_ERROR_KEYS", () => {
  it.each(Object.values(DELETE_ERROR_KEYS))("%s has a German text, not the key", (key) => {
    const text = i18n.t(key);
    expect(text).not.toBe(key);
    expect(text).toContain("konnte nicht gelöscht werden");
  });

  it("mentions the internet connection only for a network failure", () => {
    expect(i18n.t(DELETE_ERROR_KEYS.network)).toContain("Internet");
    expect(i18n.t(DELETE_ERROR_KEYS.rejected)).not.toContain("Internet");
  });
});
