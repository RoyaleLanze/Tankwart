import { deleteAccountErrorCode } from "./deleteAccountErrors";

describe("deleteAccountErrorCode", () => {
  it.each([
    [{ error: "already_deleted" }, "alreadyDeleted"],
    [{ error: "unauthorized" }, "unauthorized"],
    [{ error: "delete_failed" }, "deleteFailed"],
    [{ error: "something_else" }, "unknown"],
    [{ error: 500 }, "unknown"],
    [{}, "unknown"],
    ["<html>Bad Gateway</html>", "unknown"],
    [null, "unknown"],
    [undefined, "unknown"],
  ])("maps %j to %s", (body, code) => {
    expect(deleteAccountErrorCode(body)).toBe(code);
  });
});
