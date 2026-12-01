import { createNoticeMailbox } from "./noticeMailbox";

describe("createNoticeMailbox", () => {
  it("is empty at first", () => {
    expect(createNoticeMailbox().take()).toBeNull();
  });

  it("hands a posted notice over once", () => {
    const mailbox = createNoticeMailbox();
    mailbox.post("saved");
    expect(mailbox.take()).toBe("saved");
    expect(mailbox.take()).toBeNull();
  });

  it("keeps only the newest notice that nobody took", () => {
    const mailbox = createNoticeMailbox();
    mailbox.post("saved");
    mailbox.post("deleted");
    expect(mailbox.take()).toBe("deleted");
  });

  it("keeps separate mailboxes apart", () => {
    const first = createNoticeMailbox();
    const second = createNoticeMailbox();
    first.post("saved");
    expect(second.take()).toBeNull();
  });
});
