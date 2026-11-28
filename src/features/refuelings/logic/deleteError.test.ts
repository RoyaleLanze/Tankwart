import { deleteErrorKey, deleteErrorKind } from "./deleteError";

describe("deleteErrorKind", () => {
  it.each([
    ["a data exception", { code: "22003" }],
    ["an integrity violation", { code: "23503" }],
  ])("is rejected for %s", (_name, error) => {
    expect(deleteErrorKind(error)).toBe("rejected");
  });

  it.each([
    ["a failed fetch (empty code)", { code: "", message: "Network request failed" }],
    ["a timeout", { code: "57014" }],
    ["a thrown TypeError", new TypeError("Network request failed")],
    ["no code at all", { message: "boom" }],
    ["a non-object", "boom"],
    ["null", null],
  ])("is network for %s", (_name, error) => {
    expect(deleteErrorKind(error)).toBe("network");
  });

  it("treats a missing row as network, since deleting a missing row never errors", () => {
    expect(deleteErrorKind({ code: "PGRST116" })).toBe("network");
  });
});

describe("deleteErrorKey", () => {
  it("maps each kind to its own key", () => {
    expect(deleteErrorKey({ code: "23503" })).toBe("refuelingForm.deleteFailedRejected");
    expect(deleteErrorKey({ code: "" })).toBe("refuelingForm.deleteFailedNetwork");
  });
});
