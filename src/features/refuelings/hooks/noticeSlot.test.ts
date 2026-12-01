import { postNotice, takeNotice } from "./noticeSlot";

afterEach(() => {
  takeNotice("user-a");
});

describe("noticeSlot", () => {
  it("is empty at first", () => {
    expect(takeNotice("user-a")).toBeNull();
  });

  it("hands a posted notice over once", () => {
    postNotice("user-a", "saved");
    expect(takeNotice("user-a")).toBe("saved");
    expect(takeNotice("user-a")).toBeNull();
  });

  it("keeps only the newest notice that nobody took", () => {
    postNotice("user-a", "saved");
    postNotice("user-a", "deleted");
    expect(takeNotice("user-a")).toBe("deleted");
  });

  it("drops a notice of another user: A posts after the switch, B gets nothing", () => {
    // The form of user A was rendered for A, and the save finishes after B signed in.
    postNotice("user-a", "saved");
    expect(takeNotice("user-b")).toBeNull();
  });

  it("also empties the slot when the notice belongs to someone else", () => {
    postNotice("user-a", "saved");
    takeNotice("user-b");
    expect(takeNotice("user-a")).toBeNull();
  });
});
