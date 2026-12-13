import { changeAfterRemove, KEEP_RECEIPT, receiptView } from "./receiptChange";

const PATH = "u1/r1.jpg";

describe("receiptView", () => {
  it("shows the stored photo when nothing changed", () => {
    expect(receiptView(KEEP_RECEIPT, PATH)).toEqual({ kind: "stored", path: PATH });
  });

  it("shows nothing without a stored photo and without a change", () => {
    expect(receiptView(KEEP_RECEIPT, null)).toEqual({ kind: "none" });
  });

  it("shows the new photo instead of the stored one", () => {
    const change = { kind: "replace", uri: "file:///a.jpg" } as const;
    expect(receiptView(change, PATH)).toEqual({ kind: "local", uri: "file:///a.jpg" });
  });

  it("shows nothing once the stored photo is marked for removal", () => {
    expect(receiptView({ kind: "remove" }, PATH)).toEqual({ kind: "none" });
  });
});

describe("changeAfterRemove", () => {
  it("marks a stored photo for removal on save", () => {
    expect(changeAfterRemove(PATH, "never")).toEqual({ kind: "remove" });
    expect(changeAfterRemove(PATH, "started")).toEqual({ kind: "remove" });
  });

  it("drops a photo that was only taken, nothing to delete", () => {
    expect(changeAfterRemove(null, "never")).toEqual(KEEP_RECEIPT);
  });

  it("removes on save once an upload was started, the object may be in the bucket", () => {
    expect(changeAfterRemove(null, "started")).toEqual({ kind: "remove" });
  });
});
